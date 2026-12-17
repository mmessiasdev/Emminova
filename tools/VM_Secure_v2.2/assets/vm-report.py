#!/usr/bin/python3
import pwd, ipaddress, argparse, datetime as dt, html, json, os, re, shutil, socket, ssl, subprocess, sys, time
from pathlib import Path
from email.message import EmailMessage
from email.policy import SMTP
os.umask(0o077)
os.environ.update(LC_ALL='C', PATH='/usr/sbin:/usr/bin:/sbin:/bin')
P=argparse.ArgumentParser(); P.add_argument('--preview',action='store_true'); P.add_argument('--no-send',action='store_true'); P.add_argument('--recipient',default=None); P.add_argument('--sender',default=None); P.add_argument('--ip', help='IP de identificação, se a VM estiver atrás de NAT'); P.add_argument('--config', default='/etc/vm-report.json'); A=P.parse_args()
C={}
if Path(A.config).exists(): C=json.loads(Path(A.config).read_text())
A.recipient=C.get('recipient',A.recipient); A.sender=C.get('sender',A.sender)
sections=[]; alerts=[]
def cmd(*args, timeout=25):
    try:
        p=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,errors='replace',timeout=timeout)
        return p.returncode,p.stdout.strip(),p.stderr.strip()
    except (OSError,subprocess.TimeoutExpired) as e: return 125,'',str(e)
def row(label,value,level='info'):
    if level in ('warn','error'): alerts.append((level,label))
    return (label,str(value),level)
def add(title,*rows): sections.append((title,rows))
def result(label,args,timeout=25):
    r,o,e=cmd(*args,timeout=timeout); return row(label,o or e or '(sem saída)', 'info' if r==0 else 'warn')
def textfile(p):
    try: return Path(p).read_text()
    except OSError: return ''
def osname():
    m=re.search(r'^PRETTY_NAME="?([^"\n]+)',textfile('/etc/os-release'),re.M); return m.group(1) if m else 'Indisponível'
def cpu():
    def sample(): return list(map(int,textfile('/proc/stat').splitlines()[0].split()[1:9]))
    a=sample(); time.sleep(1); b=sample(); d=[y-x for x,y in zip(a,b)]; return round(100*(1-(d[3]+d[4])/max(sum(d),1)),1)
def pct(label,used,total):
    n=100*used/total if total else 0; return row(label,f'{n:.1f}% — {used/2**30:.2f} / {total/2**30:.2f} GiB' if total else 'Não configurado','warn' if n>=90 else 'info')
def machine_ip():
    if A.ip or C.get('ip'): return str(ipaddress.ip_address(A.ip or C['ip']))
    r,o,e=cmd('ip','-j','-4','route','get','1.1.1.1')
    try:
        if r==0:
            v=json.loads(o)[0].get('prefsrc')
            if v: return str(ipaddress.ip_address(v))
    except (ValueError,IndexError,KeyError): pass
    r,o,e=cmd('ip','-j','address','show','scope','global')
    try:
        ips=[a['local'] for i in json.loads(o) for a in i.get('addr_info',[]) if a.get('scope')=='global']
        return next((v for v in ips if ':' not in v),ips[0] if ips else 'IP indisponível')
    except (ValueError,KeyError): return 'IP indisponível'
IP='192.0.2.10' if A.preview and not A.ip else machine_ip()

def logs_section():
    rr=[result('Journald',['journalctl','--disk-usage'])]
    for label,path in [('Logs do sistema','/var/log'),('Auditd','/var/log/audit'),('PM2',(C.get('pm2_home') or '/nonexistent/.pm2')+'/logs'),('chkrootkit','/var/log/chkrootkit')]:
        if Path(path).exists(): rr.append(result(label,['du','-sh',path],timeout=90))
    r,o,e=cmd('systemd-analyze','cat-config','systemd/journald.conf')
    vals=re.findall(r'^\s*MaxRetentionSec\s*=\s*(.*?)\s*$',o,re.M)
    rr.append(row('Retenção Journald (configuração em disco)',(vals[-1] or 'Padrão') if vals else 'Sem limite de idade explícito' if r==0 else 'Não consultada'))
    rr.append(row('Meta de retenção','6 meses — política desejada, não garantia de histórico'))
    rr.append(row('Limpeza de logs','Este relatório não apaga arquivos; aplicação da política deve ser validada separadamente.'))
    add('10. Gerenciamento de logs',*rr)

def project_backup_section():
    cfg=C.get('project_backups', {})
    if not cfg.get('enabled', False): return
    rr=[]
    try:
        data=json.loads(Path(cfg.get('status_file','/var/lib/vm-backup/status.json')).read_text())
        expected=json.loads(Path('/etc/vm-backup.json').read_text())
        projects={p['name']:p for p in data['projects']}
        for p in expected['projects']:
            if not p['enabled']: continue
            name=p['name']; result=projects.get(name, {})
            if result.get('status')!='success' or result.get('remote_verified') is not True:
                rr.append(row(name,'Backup não confirmado: '+str(result.get('status','ausente')),'error')); continue
            age=(dt.datetime.now(dt.timezone.utc)-dt.datetime.fromisoformat(result['finished_at'])).total_seconds()/3600
            level='warn' if age<0 or age>cfg.get('max_age_hours',26) else 'ok'
            rr.append(row(name,f"Último backup UTC: {result['finished_at']} | {result['bytes']/1024:.2f} KiB | {result['files']} arquivos | idade {age:.2f} h | integridade remota validada na execução",level))
            policy=result.get('retention', {})
            rr.append(row(name+' — retenção',f"{policy.get('mode','não informada')} | candidatos locais: {len(policy.get('local_candidates',[]))} | remotos: {len(policy.get('remote_candidates',[]))}",'warn' if policy.get('mode')=='error' else 'info'))
        if data.get('status')!='success': rr.append(row('Execução geral',data.get('status','desconhecido'),'error'))
    except (OSError,ValueError,KeyError,TypeError) as ex:
        rr.append(row('Status do backup','Não foi possível validar o status ou a configuração','warn'))
    add('11. Backup externo dos projetos',*(rr or [row('Projetos','Nenhum projeto habilitado','warn')]))

def ntp_section():
    cfg=C.get('ntp_monitoring',{})
    if not cfg.get('enabled',False): return
    r,o,e=cmd('chronyc','tracking')
    m=re.search(r'System time\s*:\s*([0-9.]+) seconds (fast|slow)',o)
    if r or not m or not re.search(r'Leap status\s*:\s*Normal',o):
        add('12. Sincronização de horário',row('Chrony','Referência NTP não confirmada','error')); return
    n=float(m.group(1)); direction='adiantado' if m.group(2)=='fast' else 'atrasado'
    level='error' if n>=cfg.get('critical_offset_seconds',60) else 'warn' if n>=cfg.get('warning_offset_seconds',5) else 'ok'
    add('12. Sincronização de horário',row('Correção restante',f'{n:.3f} segundos — {direction}',level),row('Chrony — tracking',o))

def collect():
    add('01. Identificação',row('IP de identificação',IP),row('Hostname',socket.getfqdn()),row('Sistema',osname()),row('Kernel',os.uname().release),result('Virtualização',['systemd-detect-virt']),result('Uptime',['uptime','-p']),result('Endereços IPv4',['ip','-brief','-4','address']))
    m={k:int(v)*1024 for k,v in re.findall(r'^(\w+):\s+(\d+) kB',textfile('/proc/meminfo'),re.M)}; disk=shutil.disk_usage('/')
    add('02. Saúde do servidor',row('CPU (amostra de 1 s)',f'{cpu()}%'),pct('RAM',m['MemTotal']-m['MemAvailable'],m['MemTotal']),pct('Swap (ocupação, não pressão)',m['SwapTotal']-m['SwapFree'],m['SwapTotal']),pct('Disco /',disk.used,disk.used+disk.free),row('Carga 1/5/15 min',' / '.join(f'{v:.2f}' for v in os.getloadavg())),result('Sistemas de arquivos',['df','-h','-x','tmpfs','-x','devtmpfs']))
    services=C.get('services')
    if services is None:
        rc,units,_=cmd('systemctl','list-unit-files','--type=service','--no-legend')
        installed={l.split()[0] for l in units.splitlines() if l.split()}
        services=[x for x in ['ssh','sshd','caddy','nginx','apache2','docker','postgresql','redis-server','fail2ban','auditd','ufw'] if x+'.service' in installed and cmd('systemctl','is-enabled',x)[0]==0]
        if rc: services=['ssh']
    rr=[]
    for s in services:
        r,o,e=cmd('systemctl','is-active',s); rr.append(row(s,o or e,'ok' if r==0 else 'error'))
    r,o,e=cmd('systemctl','--failed','--no-legend','--plain'); rr.append(row('Unidades com falha',o or e or 'Nenhuma','warn' if r or o else 'ok')); add('03. Serviços essenciais',*rr)
    if C.get('pm2_user'):
        # Consult only the existing daemon, with its own Node runtime and user.
        rr=[]; home=C.get('pm2_home','/nonexistent/.pm2'); pid=textfile(home+'/pm2.pid').strip()
        user=C.get('pm2_user','')
        try:
            account=pwd.getpwnam(user)
            proc=Path('/proc')/pid
            if not pid.isdigit() or proc.stat().st_uid != account.pw_uid or not Path(home+'/rpc.sock').is_socket():
                raise ValueError('Daemon ou socket não confirmado')
            node=Path(os.readlink(proc/'exe'))
            if 'PM2' not in textfile(proc/'cmdline').upper(): raise ValueError('PID não identificado como PM2')
            binary=Path(C.get('pm2_bin',str(node.parent/'pm2')))
            if not binary.is_file(): raise ValueError('Executável PM2 não localizado; configure pm2_bin')
            r,o,e=cmd('runuser','-u',user,'--','env','HOME='+account.pw_dir,'PM2_HOME='+home,'PATH='+str(node.parent)+':/usr/local/bin:/usr/bin:/bin',str(binary),'jlist',timeout=30)
            if r: raise ValueError(f'Consulta retornou código {r}')
            # PM2 may emit a banner before the JSON. Never log the raw JSON (contains environment secrets).
            apps=None
            for match in re.finditer(r'(?m)^\s*\[',o):
                try:
                    candidate,_=json.JSONDecoder().raw_decode(o[match.start():].lstrip())
                    if isinstance(candidate,list) and all(isinstance(x,dict) for x in candidate): apps=candidate; break
                except ValueError: pass
            if apps is None: raise ValueError('Resposta PM2 não interpretável')
            for x in apps:
                env=x.get('pm2_env',{}); mon=x.get('monit',{}); status=env.get('status','?'); rr.append(row(x.get('name','?'),f'{status} | CPU {mon.get("cpu","?")}% | RAM {mon.get("memory",0)/2**20:.1f} MiB | reinícios acumulados {env.get("restart_time","?")}', 'ok' if status=='online' else 'error'))
        except (OSError,ValueError,KeyError,TypeError) as ex:
            rr.append(row('PM2',str(ex) if isinstance(ex,ValueError) else 'Consulta indisponível; verificar usuário, PID e executável','warn'))
        add('04. Aplicações PM2',*(rr or [row('PM2','Nenhum processo listado','warn')]))
    r,o,e=cmd('docker','ps','-a','--format','{{.Names}}\t{{.Status}}'); rr=[]
    if r: rr.append(row('Docker','Consulta falhou ou não instalado','warn' if shutil.which('docker') else 'info'))
    else:
        for line in o.splitlines():
            n,_,s=line.partition('\t'); rr.append(row(n,s,'ok' if s.startswith('Up') and 'unhealthy' not in s and 'starting' not in s else 'warn'))
    add('05. Containers Docker',*(rr or [row('Docker','Nenhum container listado')]))
    r,o,e=cmd('ufw','status'); rr=[row('Firewall UFW',o or e,'ok' if r==0 and o.startswith('Status: active') else 'warn')]
    r,o,e=cmd('sshd','-T'); cfg=dict(l.split(None,1) for l in o.splitlines() if ' ' in l)
    for k in ('passwordauthentication','kbdinteractiveauthentication','permitrootlogin','pubkeyauthentication'):
        v=cfg.get(k,'Indisponível'); rr.append(row('SSH global: '+k,v,'ok' if v==('yes' if k=='pubkeyauthentication' else 'no') else 'warn'))
    r,o,e=cmd('journalctl','-u','ssh.service','--since','24 hours ago','--no-pager','-o','cat'); rr.extend([row('SSH: autenticações aceitas registradas (24h)',len(re.findall(r'^Accepted ',o,re.M)) if r==0 else 'Indisponível'),row('SSH: falhas de autenticação registradas (24h)',len(re.findall(r'^Failed ',o,re.M)) if r==0 else 'Indisponível')]); r,o,e=cmd('fail2ban-client','status','sshd'); rr.append(row('Fail2Ban sshd',o or e,'info' if r==0 else 'warn')); add('06. Segurança e acessos',*rr)
    rr=[]
    r,o,e=cmd('debsums','-s',timeout=1800); output='\n'.join(x for x in (o,e) if x)
    rr.append(row('debsums',f'Código {r}\n'+(output or 'Sem ocorrências na saída'),'error' if r==2 else 'warn' if r or output else 'ok'))
    r,o,e=cmd('chkrootkit','-q',timeout=1800); output='\n'.join(x for x in (o,e) if x)
    known=set(C.get('chkrootkit_known_paths',[])); confirmed=[]; unknown=[]; headers=[]
    for line in output.splitlines():
        line=line.strip()
        if not line: continue
        if line in ('WARNING: The following suspicious files and directories were found:', 'WARNING: The following suspicious files were found in /dev:'):
            headers.append(line); continue
        if line in known and cmd('dpkg','-S',line)[0]==0: confirmed.append(line)
        else: unknown.append(line)
    if headers and not confirmed and not unknown: unknown.extend(headers)
    level='error' if re.search(r'\bINFECTED\b',output,re.I) else 'warn' if r or unknown else 'ok'
    rr.append(row('chkrootkit — classificação',f'Código {r} | Caminhos conhecidos: {len(confirmed)} | Linhas a investigar: {len(unknown)}',level))
    if unknown: rr.append(row('chkrootkit — novas ocorrências / diagnóstico','\n'.join(unknown),'info'))
    if confirmed: rr.append(row('chkrootkit — caminhos conhecidos (origem dpkg confirmada nesta execução)','\n'.join(confirmed),'info'))
    rr.append(row('chkrootkit — saída integral',output or 'Sem ocorrências na saída','info'))
    report=Path('/var/log/lynis-report.dat'); match=re.search(r'^hardening_index=(\d+)',textfile(report),re.M); rr.append(row('Lynis (último relatório)',f'{match.group(1)}/100 — {dt.datetime.fromtimestamp(report.stat().st_mtime):%d/%m/%Y %H:%M}' if match else 'Indisponível')); add('07. Integridade e ameaças',*rr)
    r,o,e=cmd('getent','ahostsv4','deb.debian.org'); rr=[row('DNS Debian','Resolveu IPv4' if r==0 and o else 'Falha','ok' if r==0 and o else 'error'),*( [result('Interface VPN',['ip','-brief','address','show',C['vpn_interface']])] if C.get('vpn_interface') else []),result('Portas locais (não teste externo)',['ss','-lntu'])]
    for host in C.get('https_hosts',[]):
        path=C.get('healthchecks',{}).get(host)
        url='https://'+host+(path or '/')
        r,o,e=cmd('curl','-sS','-o','/dev/null','-w','%{http_code} | %{time_total}s','--max-time','12',url)
        code=o.split(' | ')[0]
        if path:
            rr.append(row('Healthcheck '+host+path,o or e,'ok' if r==0 and code=='200' else 'error'))
        else:
            rr.append(row('HTTPS '+host,(o or e)+' — conectividade, não saúde funcional','error' if r or code=='000' or code.startswith('5') else 'info'))
            rr.append(row('Healthcheck '+host,'Endpoint não configurado','warn'))
        try:
            with socket.create_connection((host,443),timeout=8) as sock:
                with ssl.create_default_context().wrap_socket(sock,server_hostname=host) as tls: expiry=ssl.cert_time_to_seconds(tls.getpeercert()['notAfter'])
            days=int((expiry-time.time())//86400); rr.append(row('TLS '+host,f'{days} dias restantes','warn' if days<30 else 'ok'))
        except Exception: rr.append(row('TLS '+host,'Não validado','warn'))
    add('08. Rede e conectividade',*rr)
    rr=[]
    for name in C.get('backup_names',[]):
        if C.get("project_backups",{}).get("enabled") and name in C.get("project_backups",{}).get("replace_legacy_names",[]): continue
        files=list(Path(C.get('backup_dir','/var/backups/postgresql')).glob(name+'-*.dump')); files=[f for f in files if f.is_file()]
        if files:
            f=max(files,key=lambda p:p.stat().st_mtime); s=f.stat(); age=(time.time()-s.st_mtime)/86400; rr.append(row('Backup '+name,f'{f.name} | {s.st_size/2**20:.2f} MiB | {age:.1f} dias de idade (existência, não restauração)','warn' if age>2 or not s.st_size else 'info'))
        else: rr.append(row('Backup '+name,'Não encontrado','warn'))
    r,o,e=cmd('apt','list','--upgradable'); count=len([l for l in o.splitlines() if '/' in l]); rr.append(row('Atualizações (cache APT local)',count if r==0 else 'Indisponível','warn' if r or count else 'info')); rr.append(row('Reboot sinalizado pelo sistema','Sim' if Path('/run/reboot-required').exists() else 'Não sinalizado','warn' if Path('/run/reboot-required').exists() else 'info')); add('09. Backups e atualizações',*rr)
    logs_section()
    project_backup_section()
    ntp_section()

def esc(x): return html.escape(str(x),quote=True)
def multiline(x): return esc(x).replace("\n","<br>")
FONT="'Plus Jakarta Sans', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
colors={'ok':'#166534','warn':'#92400E','error':'#991B1B','info':'#27272A'}
if A.preview:
    add('10. Gerenciamento de logs',row('Journald','3,9 GiB (exemplo)'),row('Retenção Journald (configuração em disco)','6month (exemplo)'),row('Limpeza','Não executada pelo relatório')); add('01. Identificação',row('IP de identificação',IP),row('Servidor','vm.exemplo.local (exemplo)'),row('Sistema','Debian 12')); add('02. Saúde',row('RAM','21%'),row('Swap','95%','warn')); add('03. Serviços',row('SSH','active','ok')); add('07. Integridade',row('debsums','Sem saída — exemplo','ok'),row('chkrootkit','Ocorrências a revisar — exemplo','warn'))
else: collect()
status='ATENÇÃO' if any(x[0]=='error' for x in alerts) else 'REVISÃO' if alerts else 'SEM ALERTAS NOS TESTES'
stamp=dt.datetime.now().astimezone().strftime('%d/%m/%Y %H:%M:%S %Z'); host=socket.getfqdn() if not A.preview else 'vm.exemplo.local'; title=f'Relatório diário do servidor — {status}'
plain=[title,IP,host,stamp]; blocks=[]
for heading,rows in sections:
    plain.append('\n'+heading); parts=[]
    for label,value,level in rows:
        plain.append(f'{label}: {value}'); parts.append(f'<tr><td style="padding:12px 16px;border-bottom:1px solid #E5E5E5;"><div style="font-size:12px;color:#6B7280">{esc(label)}</div><div style="white-space:pre-wrap;word-break:break-word;font-size:14px;line-height:1.5;color:{colors[level]}">{multiline(value)}</div></td></tr>')
    blocks.append(f'<h2 style="font-size:17px;margin:24px 0 10px">{esc(heading)}</h2><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F5F7FA;border-radius:12px">'+''.join(parts)+'</table>')
notes='Monitoramento somente de leitura. Resultados não garantem ausência de ameaças. HTTPS na raiz não comprova saúde funcional da API. Healthcheck valida HTTP 200 no endpoint configurado. Caminhos conhecidos não são garantia de integridade. Cache APT não é atualizado por este script. Logs SSH dependem da retenção local. Não há remoção automática.'
plain.extend(['\nPontos de atenção: '+(', '.join(x[1] for x in alerts) or 'Nenhum nos testes executados'),notes]); body='\n'.join(plain)
page=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#F5F7FA;font-family:{FONT}"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px"><tr><td style="background:#0A0A0A;color:white;padding:24px;border-radius:20px 20px 0 0"><strong style="font-size:24px">{esc(IP)}</strong><div style="font-size:12px;color:#A1A1AA;margin-top:6px">MONITORAMENTO DE INFRAESTRUTURA</div></td></tr><tr><td style="background:#FFFFFF;padding:28px;border:1px solid #E5E5E5;border-radius:0 0 20px 20px;color:#0A0A0A"><h1 style="font-size:23px;margin:0 0 12px">Relatório diário do servidor</h1><p style="color:#6B7280">{esc(host)} · {esc(stamp)}</p><p style="font-weight:bold;color:{colors['error' if status=='ATENÇÃO' else 'warn' if alerts else 'ok']}">{esc(status)}</p>{''.join(blocks)}<h2 style="font-size:17px">Pontos de atenção</h2><p>{esc(', '.join(x[1] for x in alerts) or 'Nenhum nos testes executados')}</p><p style="font-size:12px;color:#6B7280;border-top:1px solid #E5E5E5;padding-top:16px">{esc(notes)}</p></td></tr><tr><td align="center" style="padding:20px;color:#6B7280;font-size:12px">E-mail automático · Monitoramento de infraestrutura · {esc(IP)}</td></tr></table></td></tr></table></body></html>'''
if A.preview or A.no_send: print(page); sys.exit(0)
if not A.sender or not A.recipient: P.error('Configure sender e recipient em /etc/vm-report.json ou via argumentos.')
print(body,flush=True)
msg=EmailMessage(policy=SMTP); msg['From']=A.sender; msg['To']=A.recipient; msg['Subject']=f'[{IP}] Relatório da VM | {status} | {stamp[:10]}'; msg['Date']=dt.datetime.now().astimezone(); msg.set_content(body); msg.add_alternative(page,subtype='html')
try:
    p=subprocess.run(['/usr/bin/msmtp','--file=/etc/vm-secure/msmtprc','-t'] if C.get('smtp_transport')=='msmtp-dedicated' else ['/usr/sbin/sendmail','-t','-oi'],input=msg.as_bytes(),timeout=90); sys.exit(p.returncode)
except (OSError,subprocess.TimeoutExpired) as e: print('Falha SMTP:',e,file=sys.stderr); sys.exit(1)
