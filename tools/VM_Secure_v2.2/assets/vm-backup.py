#!/usr/bin/env python3
import datetime as dt
import fcntl
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import uuid

os.umask(0o077)
STATE = pathlib.Path('/var/lib/vm-backup')
CONFIG = pathlib.Path('/etc/vm-backup.json')

def now():
    return dt.datetime.now(dt.timezone.utc).isoformat()

def run(args, **kw):
    print('Executando:', args[0], flush=True)
    return subprocess.run(args, check=True, timeout=3600, **kw)

def save_status(status):
    fd, name = tempfile.mkstemp(dir=STATE)
    with os.fdopen(fd, 'w') as f:
        json.dump(status, f, indent=2, ensure_ascii=False)
        f.write('\n')
        f.flush()
        os.fsync(f.fileno())
    os.replace(name, STATE / 'status.json')

def digest(path):
    with path.open('rb') as f:
        h = hashlib.sha256()
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
        return h.hexdigest()

def backup(c, p, result):
    name = p['name']
    if not re.fullmatch(r'[A-Za-z0-9_-]+', name):
        raise ValueError('Nome de projeto invalido')
    remote = p['remote']
    if not re.fullmatch(r'[A-Za-z0-9_-]+:[A-Za-z0-9_/-]*', remote):
        raise ValueError('Remote invalido')
    user = c['rclone_user']
    rc = ['runuser', '-u', user, '--', 'rclone', '--config', c['rclone_config']]
    # Require the configured destination to actually be a crypt backend.
    # Do not print the config, which contains credentials.
    import configparser
    cp = configparser.RawConfigParser()
    with open(c['rclone_config']) as f:
        cp.read_file(f)
    if cp.get(remote.split(':', 1)[0], 'type', fallback='') != 'crypt':
        raise ValueError('Destino nao e crypt')
    ident = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%d_%H%M%SZ') + '-' + uuid.uuid4().hex[:12]
    parent = pathlib.Path(c['backup_dir']) / name
    parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    directory = parent / ident
    directory.mkdir(mode=0o700)
    result.update(backup_id=ident, local=str(directory), remote=remote.rstrip('/') + ('' if remote.endswith(':') else '/') + ident)
    db = p['database']
    if db['type'] != 'postgresql':
        raise ValueError('Banco nao suportado')
    dump = directory / (db['name'] + '.dump')
    if not re.fullmatch(r'[A-Za-z0-9_-]+', db['name']):
        raise ValueError('Nome de banco invalido')
    if db['mode'] == 'native':
        cmd = ['runuser', '-u', db['user'], '--', 'pg_dump', '-Fc', '-Z', '9', '-p', str(db.get('port',5432)), '-d', db['name']]
        validate = ['pg_restore', '--list', str(dump)]
    elif db['mode'] == 'docker':
        cmd = ['docker', 'exec', db['container'], 'pg_dump', '-Fc', '-Z', '9', '-U', db['user'], '-d', db['name']]
        validate = ['docker', 'exec', '-i', db['container'], 'pg_restore', '--list']
    else:
        raise ValueError('Modo de banco invalido')
    env = os.environ.copy()
    env.pop('PGPASSWORD', None)
    # No password in argv or logs. Privileged users can inspect the environment.
    if db.get('auth') == 'password':
        secrets_path = pathlib.Path('/etc/vm-secure/pg-passwords.json')
        st = secrets_path.stat()
        if secrets_path.is_symlink() or st.st_uid != 0 or st.st_mode & 0o077:
            raise ValueError('Arquivo de credenciais PostgreSQL inseguro')
        password = json.loads(secrets_path.read_text()).get(name)
        if not isinstance(password, str) or not password:
            raise ValueError('Credencial PostgreSQL ausente')
        env['PGPASSWORD'] = password
        if db['mode'] == 'native':
            cmd = ['pg_dump','-w','-h','127.0.0.1','-U',db['user'],'-Fc','-Z','9','-p',str(db.get('port',5432)),'-d',db['name']]
        else:
            cmd = ['docker','exec','-e','PGPASSWORD',db['container'],'pg_dump','-w','-Fc','-Z','9','-U',db['user'],'-d',db['name']]
    else:
        cmd.insert(cmd.index('pg_dump')+1, '-w')
    with dump.open('xb') as f:
        run(cmd, stdout=f, cwd='/tmp', env=env)
    env.pop('PGPASSWORD', None)
    if not dump.stat().st_size:
        raise ValueError('Dump vazio')
    with dump.open('rb') as f:
        run(validate, stdin=f, stdout=subprocess.DEVNULL)
    files = [dump]
    if p['storage']['enabled']:
        source = pathlib.Path(p['storage']['path'])
        if not source.is_dir() or source.is_symlink():
            raise ValueError('Storage ausente ou link simbolico')
        archive = directory / 'storage.tar.gz'
        run(['tar', '-czf', str(archive), '-C', str(source.parent), '--', source.name])
        run(['gzip', '-t', str(archive)])
        run(['tar', '-tzf', str(archive)], stdout=subprocess.DEVNULL)
        files.append(archive)
    meta = directory / 'backup-info.json'
    meta.write_text(json.dumps({'project':name,'created_at_utc':now(),'backup_id':ident,'database':db['name'],'consistency':'database snapshot; storage copied separately'}, indent=2)+'\n')
    files.append(meta)
    sums = directory / 'SHA256SUMS'
    sums.write_text(''.join(f'{digest(f)}  {f.name}\n' for f in files))
    run(['sha256sum','-c','SHA256SUMS'], cwd=directory)
    # Root-only local backup stays private; Rclone gets a transient copy readable by dev.
    import pwd
    import shutil
    account = pwd.getpwnam(user)
    with tempfile.TemporaryDirectory(prefix='vm-backup-upload-', dir='/var/tmp') as staging:
        for f in directory.iterdir():
            target = pathlib.Path(staging) / f.name
            shutil.copyfile(f, target)
            os.chmod(target, 0o400)
            os.chown(target, account.pw_uid, account.pw_gid)
        os.chown(staging, account.pw_uid, account.pw_gid)
        run(rc + ['copy', staging, result['remote'], '--immutable'])
        # Check remote against staging, then verify staging against original hashes.
        run(rc + ['check', staging, result['remote'], '--download'])
        for f in directory.iterdir():
            if digest(f) != digest(pathlib.Path(staging)/f.name):
                raise ValueError('Divergencia no staging')
    result.update(status='success', bytes=sum(f.stat().st_size for f in directory.iterdir()), files=len(list(directory.iterdir())), remote_verified=True)

def retention_plan(c, p):
    # Only records of successful v1.1 executions are eligible. No deletion in this release.
    policy = c.get('retention', {})
    if not policy.get('enabled', False):
        return {'mode': 'disabled'}
    if policy.get('dry_run') is not True:
        raise ValueError('Esta versao aceita somente dry_run=true')
    minimum = policy.get('minimum_backups', 3)
    local_days = policy.get('local_days', 7)
    remote_days = policy.get('remote_days', 180)
    if any(type(n) is not int or n < 1 for n in (minimum, local_days, remote_days)) or minimum < 3:
        raise ValueError('Politica de retencao invalida')
    folder = STATE / 'verified' / p['name']
    records = []
    for path in folder.glob('*.json'):
        record = json.loads(path.read_text())
        if record.get('remote_verified') is True and record.get('status') == 'success':
            records.append(record)
    records.sort(key=lambda x: x['finished_at'], reverse=True)
    rc = ['runuser', '-u', c['rclone_user'], '--', 'rclone', '--config', c['rclone_config']]
    listing = run(rc + ['lsf', p['remote'], '--dirs-only'], capture_output=True, text=True).stdout
    remote_ids = set(x.rstrip('/') for x in listing.splitlines())
    parent = pathlib.Path(c['backup_dir']) / p['name']
    eligible = []
    for rec in records:
        ident = rec['backup_id']
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}_\d{6}Z-[a-f0-9]{12}', ident):
            continue
        dest = p['remote'].rstrip('/') + ('' if p['remote'].endswith(':') else '/') + ident
        if rec.get('remote') != dest or ident not in remote_ids:
            continue
        eligible.append(rec)
    local_ids = [r for r in eligible if (parent / r['backup_id']).is_dir() and not (parent / r['backup_id']).is_symlink()]
    def candidates(items, days):
        return [r['backup_id'] for r in items[minimum:] if (dt.datetime.now(dt.timezone.utc)-dt.datetime.fromisoformat(r['finished_at'])).total_seconds() >= days*86400]
    return {'mode': 'dry_run', 'verified_remote_records': len(eligible), 'verified_local_records': len(local_ids), 'local_candidates': candidates(local_ids, local_days), 'remote_candidates': candidates(eligible, remote_days), 'note': 'Simulacao baseada no historico v1.1 e existencia atual; nenhuma exclusao'}

def record_success(result):
    folder = STATE / 'verified' / result['name']
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    target = folder / (result['backup_id'] + '.json')
    with target.open('x') as f:
        json.dump(result, f, indent=2)
        f.flush()
        os.fsync(f.fileno())

def notify_failure(c, status):
    from email.message import EmailMessage
    cfg = c.get('notifications', {})
    if not cfg.get('enabled', False):
        return
    msg = EmailMessage()
    msg['From'] = cfg['sender']
    msg['To'] = cfg['recipient']
    msg['Subject'] = '[VM Backup] Falha ou pendencia na execucao'
    lines = ['Status: ' + status['status'], 'Inicio UTC: ' + status['started_at']]
    lines.extend(p['name'] + ': ' + p['status'] for p in status['projects'])
    lines.append('Consultar: sudo journalctl -u vm-backup.service -n 100 --no-pager')
    msg.set_content('\n'.join(lines))
    run(['/usr/bin/msmtp','--file=/etc/vm-secure/msmtprc','-t'] if cfg.get('transport')=='msmtp-dedicated' else ['/usr/sbin/sendmail','-t','-oi'], input=msg.as_bytes())

def main():
    STATE.mkdir(mode=0o700, exist_ok=True)
    with (STATE/'backup.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print('Backup ja em execucao', file=sys.stderr)
            return 1
        status={'started_at':now(),'status':'running','projects':[]}
        save_status(status)
        c={}
        try:
            c=json.loads(CONFIG.read_text())
            if c.get('retention_enabled') is not False:
                raise ValueError('Retencao ainda nao implementada; mantenha false')
            if c.get('retention', {}).get('enabled') and c['retention'].get('dry_run') is not True:
                raise ValueError('Exclusao real nao habilitada nesta versao')
            enabled=[p for p in c['projects'] if p['enabled']]
            if not enabled:
                raise ValueError('Nenhum projeto habilitado')
            for p in enabled:
                result={'name':p['name'],'status':'running','started_at':now()}
                status['projects'].append(result)
                save_status(status)
                try:
                    backup(c,p,result)
                    result['finished_at']=now()
                    record_success(result)
                except Exception as e:
                    result.update(status='failed',error=str(e))
                    print('Falha:', p['name'], str(e), file=sys.stderr)
                finally:
                    result['finished_at']=now()
                    save_status(status)
            status['status']='success' if all(p['status']=='success' for p in status['projects']) else 'failed'
            if status['status']=='success':
                for p,result in zip(enabled,status['projects']):
                    try:
                        result['retention']=retention_plan(c,p)
                    except Exception as e:
                        result['retention']={'mode':'error','error':str(e)}
                        status['status']='warning'
        except Exception as e:
            status.update(status='failed',error=str(e))
            print(str(e),file=sys.stderr)
        finally:
            status['finished_at']=now()
            save_status(status)
        if status['status']!='success':
            try:
                notify_failure(c,status)
            except Exception as e:
                print('Falha na notificacao:',str(e),file=sys.stderr)
        return int(status['status']!='success')

if __name__=='__main__':
    sys.exit(main())
