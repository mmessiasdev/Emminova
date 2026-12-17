#!/usr/bin/env python3
"""Install only explicitly supplied secrets. Never print credentials."""
import argparse, configparser, io, json, os, pathlib, pwd, re, subprocess, sys, tempfile
os.umask(0o077)
BASE = pathlib.Path('/etc/vm-secure')

def no_line(value):
    if not isinstance(value, str) or not value or any(ord(c) < 32 or ord(c) == 127 for c in value):
        raise ValueError('Valor ausente ou com caracteres de controle')
    return value

def atom(value):
    value = no_line(value)
    if not re.fullmatch(r'[A-Za-z0-9_.@+%\-]+', value):
        raise ValueError('Identificador invalido')
    return value

def newfile(path, data):
    # Exclusive creation: never overwrite existing configuration.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())

def obscure(value):
    p = subprocess.run(['rclone','obscure','-'], input=no_line(value)+'\n', text=True, capture_output=True, timeout=30)
    if p.returncode or not re.fullmatch(r'[A-Za-z0-9_-]+',p.stdout.strip()):
        raise RuntimeError('Falha no rclone obscure; verifique a versao')
    return p.stdout.strip()

def rclone_install(c):
    user = atom(c['user']); account = pwd.getpwnam(user)
    if os.getuid() != account.pw_uid or os.getuid() == 0:
        raise ValueError('Execute como o usuario Rclone informado, sem sudo root')
    path = pathlib.Path(c['config']); home = pathlib.Path(account.pw_dir).resolve()
    if path != home / '.config/rclone/rclone.conf':
        raise ValueError('Caminho Rclone diferente do home da conta; ajuste manualmente')
    for d in (home / '.config', path.parent):
        if d.is_symlink(): raise ValueError('Diretorio Rclone e link simbolico')
        d.mkdir(mode=0o700, exist_ok=True)
        if d.stat().st_uid != os.getuid(): raise ValueError('Diretorio Rclone pertence a outra conta')
    path.parent.chmod(0o700)
    cp=configparser.RawConfigParser(strict=True)
    old=None
    if path.is_symlink(): raise ValueError('Configuracao Rclone e link simbolico')
    if path.exists():
        if not path.is_file() or path.stat().st_uid != os.getuid(): raise ValueError('Configuracao Rclone nao pertence ao usuario')
        old=path.read_bytes()
        cp.read_string(old.decode('utf-8'))  # encrypted config intentionally unsupported
        path.chmod(0o600)
    names={n.lower() for n in cp.sections()}
    entries=[]
    for x in c['drive']:
        name=atom(x['name']); token=x['token']
        if not isinstance(token,dict) or not token.get('access_token') or not token.get('refresh_token') or not token.get('expiry'): raise ValueError('Token OAuth incompleto')
        scope=x['scope']
        if scope not in ('drive.file','drive'): raise ValueError('Escopo OAuth invalido')
        d={'type':'drive','client_id':no_line(x['client_id']),'client_secret':no_line(x['client_secret']),'scope':scope,'token':json.dumps(token,separators=(',',':'))}
        if x.get('team_drive'): d['team_drive']=atom(x['team_drive'])
        entries.append((name,d))
    for x in c['crypt']:
        name=atom(x['name']); upstream=atom(x['upstream']); remote=no_line(x['remote'])
        if not remote.startswith(upstream+':') or not re.fullmatch(r'[A-Za-z0-9_-]+:[A-Za-z0-9_./-]+',remote): raise ValueError('Destino Crypt invalido')
        entries.append((name,{'type':'crypt','remote':remote,'filename_encryption':'standard','directory_name_encryption':'true','password':obscure(x['password']),'password2':obscure(x['password2'])}))
    for name,d in entries:
        if name.lower() in names: raise ValueError('Remote ja existe: nao sera substituido')
        names.add(name.lower()); cp[name]=d
    for x in c['crypt']:
        if cp.get(x['upstream'],'type',fallback='')!='drive': raise ValueError('Remote Google Drive de origem nao encontrado')
    if not entries: raise ValueError('Nenhum remote novo')
    out=io.StringIO(); cp.write(out)
    if old is None: newfile(path,out.getvalue())
    else:
        # Preserve original and detect concurrent edits before atomically replacing.
        import datetime
        backup=path.with_name(path.name+'.bak-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
        newfile(backup,old.decode('utf-8'))
        fd,tmp=tempfile.mkstemp(dir=path.parent,prefix='.rclone-')
        try:
            with os.fdopen(fd,'w') as f: f.write(out.getvalue()); f.flush(); os.fsync(f.fileno())
            if path.is_symlink() or path.read_bytes()!=old: raise ValueError('Configuracao alterada durante instalacao')
            os.replace(tmp,path)
        finally:
            if os.path.exists(tmp): os.unlink(tmp)
    print('Rclone configurado; teste conexao e recuperacao criptografada.')

def rootdir():
    if os.geteuid()!=0: raise ValueError('Esta etapa exige sudo')
    if BASE.is_symlink(): raise ValueError('Diretorio de credenciais e link simbolico')
    BASE.mkdir(mode=0o700,exist_ok=True)
    if BASE.stat().st_uid!=0: raise ValueError('Diretorio de credenciais nao pertence a root')
    BASE.chmod(0o700)

def smtp_install(c):
    rootdir(); host=atom(c['host']); user=atom(c['user']); sender=atom(c['sender']); port=int(c['port'])
    if port not in (465,587): raise ValueError('Porta SMTP invalida')
    password=no_line(c['password'])
    conf=BASE/'msmtprc'; secret=BASE/'smtp-password'
    if any(p.exists() or p.is_symlink() for p in (conf,secret)): raise ValueError('SMTP dedicado ja existe; atualize manualmente')
    data=f'defaults\nauth on\ntls on\ntls_starttls {"on" if port==587 else "off"}\ntls_trust_file /etc/ssl/certs/ca-certificates.crt\naccount default\nhost {host}\nport {port}\nfrom {sender}\nuser {user}\npasswordeval "cat /etc/vm-secure/smtp-password"\n'
    newfile(secret,password+'\n')
    try: newfile(conf,data)
    except Exception: secret.unlink(); raise
    print('SMTP dedicado instalado. Transporte global nao alterado.')

def pg_install(c):
    rootdir()
    if not isinstance(c,dict) or not c: raise ValueError('Nenhum projeto informado')
    for k,v in c.items(): atom(k); no_line(v)
    newfile(BASE/'pg-passwords.json',json.dumps(c,indent=2)+'\n')
    print('Credenciais PostgreSQL instaladas.')

def main():
    p=argparse.ArgumentParser();p.add_argument('kind',choices=['rclone','smtp','postgres']);p.add_argument('file');a=p.parse_args()
    try:
        c=json.loads(pathlib.Path(a.file).read_text())
        {'rclone':rclone_install,'smtp':smtp_install,'postgres':pg_install}[a.kind](c)
    except Exception as e:
        # Never echo raw exceptions that may contain tokens, passwords or file contents.
        print('Instalacao recusada. Verifique usuario, caminho, dependencias, JSON e arquivos/remotes existentes. Tipo: '+type(e).__name__,file=sys.stderr);return 1
    return 0
if __name__=='__main__':sys.exit(main())
