# Backup e recuperação de chaves SSH administrativas

Referência fornecida pelo usuário, com nomes genéricos e IP de documentação. Consulte o roteiro interativo para personalizar. Os comandos abaixo são referência, não um script único.

BACKUP E RECUPERAÇÃO DE CHAVES SSH ADMINISTRATIVAS
Acesso Administrativo de Emergência - Break Glass
OpenSSH + ED25519 + Windows + Debian / Ubuntu
Recuperação de acesso sem comprometer o hardening da VM




## 01. IDENTIFICAÇÃO DO AMBIENTE


Ambiente utilizado como referência:

IP público da VM: 192.0.2.10
Hostname: vm.example.com
Usuário administrativo: adminvm
Porta SSH: 22
Tipo de chave: ED25519
Sistema operacional: Debian / Ubuntu


Configurações de segurança existentes:

Autenticação SSH por chave pública habilitada
Autenticação SSH por senha desabilitada
Login SSH diretamente como root desabilitado
Fail2Ban habilitado
Firewall UFW habilitado


O objetivo deste procedimento é garantir a recuperação
do acesso administrativo em situações como:

Formatação do computador
Falha no armazenamento do computador
Perda da chave privada
Exclusão acidental da chave privada
Roubo do computador
Comprometimento da chave administrativa
Substituição do computador administrativo
Revogação da chave principal




## 02. IDENTIFICAÇÃO DAS CHAVES SSH EXISTENTES


Executar no PowerShell do computador administrativo.


Listar os arquivos existentes no diretório SSH:

```text
Get-ChildItem "$env:USERPROFILE\.ssh" -Force
```

Verificar a existência da chave privada administrativa:

```text
Test-Path "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Verificar a existência da chave pública correspondente:

```text
Test-Path "$env:USERPROFILE\.ssh\vm_admin_ed25519.pub"
```

Resultado esperado:

True
True


Arquivos utilizados neste ambiente:

vm_admin_ed25519
vm_admin_ed25519.pub


Chave privada:

C:\Users\USUARIO\.ssh\vm_admin_ed25519


Chave pública:

C:\Users\USUARIO\.ssh\vm_admin_ed25519.pub


A chave privada é utilizada para autenticação.

A chave pública é cadastrada no servidor.

Não confundir a chave privada com o arquivo .pub.


Consultar a fingerprint da chave pública:

```text
ssh-keygen -lf "$env:USERPROFILE\.ssh\vm_admin_ed25519.pub"
```

Registrar a fingerprint na documentação interna.

A fingerprint permite identificar a chave
sem expor seu conteúdo privado.




## 03. VERIFICAÇÃO DA PASSPHRASE DA CHAVE ADMINISTRATIVA


A passphrase é uma senha utilizada para proteger
a chave privada SSH armazenada no computador.

A passphrase não é a senha do usuário Linux.

A passphrase não é a senha utilizada pelo sudo.

A passphrase não é armazenada no servidor SSH.


Verificar se a chave privada possui passphrase:

```text
ssh-keygen -y -f "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Caso seja solicitado:

Enter passphrase:


A chave privada possui proteção por passphrase.


Caso a chave pública seja apresentada diretamente,
sem solicitar uma senha, a chave privada não possui
passphrase.


Recomenda-se utilizar uma passphrase forte
em todas as chaves administrativas.




## 04. ADICIONAR OU ALTERAR A PASSPHRASE


Executar no PowerShell do computador administrativo.


Antes de modificar a chave principal,
manter uma conexão administrativa ativa com a VM.


Registrar a fingerprint atual:

```text
ssh-keygen -lf "$env:USERPROFILE\.ssh\vm_admin_ed25519.pub"
```

Adicionar ou modificar a passphrase da chave privada:

```text
ssh-keygen -p -a 100 -f "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Caso a chave já possua passphrase,
informar a senha atual.


Caso não possua, pressionar ENTER quando solicitado
pela passphrase anterior, se essa solicitação aparecer.


Informar a nova passphrase.

Confirmar a nova passphrase.


Utilizar uma senha forte, exclusiva e armazenada
em um cofre corporativo de credenciais.


O parâmetro -a 100 aumenta o número de rodadas
da função de derivação da chave utilizada para
proteger a chave privada com passphrase.


Validar novamente a chave privada:

```text
ssh-keygen -y -f "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Resultado esperado:

Solicitação da nova passphrase.


Após informar a passphrase correta,
deverá ser apresentada a chave pública correspondente.


Consultar novamente a fingerprint:

```text
ssh-keygen -lf "$env:USERPROFILE\.ssh\vm_admin_ed25519.pub"
```

A fingerprint deverá permanecer igual à anterior.

A alteração da passphrase não modifica o par
de chaves criptográficas.


Não é necessário cadastrar novamente a chave pública.

Não é necessário modificar o authorized_keys.

Não é necessário reiniciar o SSH.


Testar uma nova conexão administrativa:

```text
ssh -o IdentitiesOnly=yes -i "$env:USERPROFILE\.ssh\vm_admin_ed25519" adminvm@192.0.2.10
```

Informar a passphrase da chave privada.


Validar o acesso administrativo:

```text
whoami

sudo -v

sudo whoami
```

Resultado esperado:

adminvm
root


Somente encerrar a conexão administrativa anterior
após confirmar que a nova conexão funciona normalmente.




## 05. BACKUP DA CHAVE ADMINISTRATIVA


Arquivos recomendados para backup:

vm_admin_ed25519
vm_admin_ed25519.pub
config
known_hosts


vm_admin_ed25519:

Chave privada administrativa.
Arquivo indispensável para recuperação do acesso.


vm_admin_ed25519.pub:

Chave pública correspondente.
Facilita a identificação e o cadastramento da chave.


config:

Configurações personalizadas das conexões SSH.
Pode conter aliases, usuários, portas e endereços.


known_hosts:

Identificação dos servidores SSH conhecidos.
Auxilia na validação da identidade dos servidores.


Não é necessário realizar backup de toda a pasta .ssh.

Realizar backup somente dos arquivos necessários
e previamente identificados.


Locais recomendados para armazenamento:

Cofre corporativo de credenciais
KeePassXC
Bitwarden corporativo com suporte a anexos
Pendrive criptografado com BitLocker
Unidade externa criptografada
Google Drive utilizando criptografia adicional


Locais não recomendados:

Google Drive sem criptografia adicional
OneDrive sem criptografia adicional
Pendrive sem criptografia
Diretórios públicos ou compartilhados
Repositórios Git
Email
WhatsApp
Telegram
Servidores acessíveis por terceiros
A própria VM que depende da chave para recuperação




## 06. BACKUP EM UMA UNIDADE EXTERNA CRIPTOGRAFADA


Este procedimento considera uma unidade externa
previamente criptografada e desbloqueada.

Exemplo de unidade externa:

E:\


Confirmar a identificação da unidade antes de copiar
qualquer arquivo confidencial.


Executar no PowerShell:

```text
Get-Volume
```

Caso utilize BitLocker, verificar seu estado:

```text
manage-bde -status E:
```

Confirmar que a unidade está criptografada
e com a proteção habilitada.


Definir o diretório de destino:

```text
$Destino = "E:\BACKUP-SSH\192.0.2.10"
```

Criar o diretório:

```text
New-Item -ItemType Directory -Force -Path $Destino
```

Copiar a chave privada:

```text
Copy-Item "$env:USERPROFILE\.ssh\vm_admin_ed25519" -Destination "$Destino\" -ErrorAction Stop
```

Copiar a chave pública:

```text
Copy-Item "$env:USERPROFILE\.ssh\vm_admin_ed25519.pub" -Destination "$Destino\" -ErrorAction Stop
```

Copiar a configuração SSH, caso exista:

```text
if (Test-Path "$env:USERPROFILE\.ssh\config") {
    Copy-Item "$env:USERPROFILE\.ssh\config" -Destination "$Destino\" -ErrorAction Stop
}
```

Copiar o arquivo known_hosts, caso exista:

```text
if (Test-Path "$env:USERPROFILE\.ssh\known_hosts") {
    Copy-Item "$env:USERPROFILE\.ssh\known_hosts" -Destination "$Destino\" -ErrorAction Stop
}
```

Verificar os arquivos copiados:

```text
Get-ChildItem $Destino -Force
```

Resultado esperado:

vm_admin_ed25519
vm_admin_ed25519.pub
config, caso exista
known_hosts, caso exista


Não armazenar a passphrase em um arquivo TXT
junto das chaves privadas.


A passphrase deverá ser armazenada separadamente
em um cofre corporativo de credenciais.


Guardar também a chave de recuperação da unidade
criptografada em um local independente.




## 07. VALIDAÇÃO DA INTEGRIDADE DO BACKUP


Calcular o hash SHA-256 da chave privada original:

```text
Get-FileHash -Algorithm SHA256 "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Calcular o hash SHA-256 da chave privada armazenada:

```text
Get-FileHash -Algorithm SHA256 "$Destino\vm_admin_ed25519"
```

Os hashes deverão ser idênticos.


Comparar automaticamente os arquivos:

```text
$Original = (Get-FileHash -Algorithm SHA256 "$env:USERPROFILE\.ssh\vm_admin_ed25519").Hash

$Backup = (Get-FileHash -Algorithm SHA256 "$Destino\vm_admin_ed25519").Hash

if ($Original -eq $Backup) {
    Write-Host "SUCESSO: Backup da chave privada validado." -ForegroundColor Green
} else {
    Write-Host "ERRO: Divergencia na chave privada." -ForegroundColor Red
}
```

Resultado esperado:

SUCESSO: Backup da chave privada validado.


Validar também a chave pública armazenada:

```text
$OriginalPublica = (Get-FileHash -Algorithm SHA256 "$env:USERPROFILE\.ssh\vm_admin_ed25519.pub").Hash

$BackupPublica = (Get-FileHash -Algorithm SHA256 "$Destino\vm_admin_ed25519.pub").Hash

if ($OriginalPublica -eq $BackupPublica) {
    Write-Host "SUCESSO: Backup da chave publica validado." -ForegroundColor Green
} else {
    Write-Host "ERRO: Divergencia na chave publica." -ForegroundColor Red
}
```

Validar a fingerprint da chave pública armazenada:

```text
ssh-keygen -lf "$Destino\vm_admin_ed25519.pub"
```

A fingerprint deverá corresponder à chave original.


Validar se a chave privada armazenada pode ser utilizada:

```text
ssh-keygen -y -f "$Destino\vm_admin_ed25519"
```

Informar a passphrase quando solicitado.


O comando deverá apresentar a chave pública
correspondente à chave privada armazenada.


Após concluir as validações,
bloquear ou ejetar com segurança a unidade externa.




## 08. BACKUP EM COFRE CORPORATIVO DE CREDENCIAIS


Caso a empresa utilize um cofre de credenciais,
criar um registro exclusivo para a VM.


Nome sugerido:

VM ADMIN - 192.0.2.10 - SSH Administrativo


Informações recomendadas para o registro:

Hostname: vm.example.com
IP: 192.0.2.10
Porta SSH: 22
Usuário: adminvm
Tipo de chave: ED25519
Fingerprint da chave pública
Data de criação
Data do último teste de recuperação
Responsável pelo acesso
Finalidade: Acesso administrativo


Anexar os arquivos:

vm_admin_ed25519
vm_admin_ed25519.pub


Armazenar a passphrase em um registro protegido,
preferencialmente separado da chave privada
e com controle de acesso adequado.


Garantir que o cofre possua:

Criptografia
Autenticação multifator, quando disponível
Controle de acesso individual
Política de recuperação
Backup independente
Registro de acessos, quando disponível


Caso utilize KeePassXC,
realizar backup também do arquivo .kdbx.


Não armazenar a senha mestra do cofre
junto do próprio arquivo .kdbx.


Confirmar que o acesso ao cofre não depende
exclusivamente da VM que será recuperada.




## 09. BACKUP NO GOOGLE DRIVE


Caso seja necessário utilizar o Google Drive,
aplicar criptografia antes do envio.


Não enviar a chave privada diretamente
para uma pasta comum do Google Drive.


Opções de proteção:

Arquivo KeePassXC (.kdbx)
Arquivo 7-Zip (.7z) com criptografia AES-256
Cofre criptografado
Rclone Crypt com credenciais de recuperação independentes


Exemplo utilizando 7-Zip:

Instalar o 7-Zip pelo site oficial:

https://www.7-zip.org/


Selecionar a chave privada e a chave pública.

Clicar com o botão direito.

Selecionar 7-Zip.

Selecionar Adicionar ao arquivo.


Configurar:

Formato do arquivo: 7z
Método de criptografia: AES-256
Senha: Senha forte e exclusiva
Criptografar nomes dos arquivos: Habilitado


Nome sugerido:

VM-ADMIN-192.0.2.10-SSH.7z


Guardar a senha de criptografia em cofre seguro.


Após gerar o arquivo criptografado,
realizar um teste de abertura.

Confirmar se a senha é solicitada.

Confirmar se os arquivos podem ser recuperados.


Enviar somente o arquivo criptografado ao Google Drive.


Não enviar a senha no mesmo diretório.

Não enviar as chaves privadas desprotegidas.

Não utilizar a mesma senha da conta Google
como senha do arquivo criptografado.


Habilitar autenticação multifator na conta Google.


O armazenamento remoto deverá permitir recuperação
mesmo que a VM original esteja indisponível.




## 10. CRIAÇÃO DE UMA CHAVE SSH DE EMERGÊNCIA


Além do backup da chave principal,
recomenda-se criar uma segunda chave independente.


Nome sugerido:

vm_emergency_ed25519


A chave de emergência deverá ser utilizada
exclusivamente para recuperação administrativa.


A chave de emergência será independente
da chave administrativa principal.


A cópia da chave principal protege contra
perda ou exclusão do arquivo.

Uma chave independente de emergência protege
também contra a necessidade de revogar a chave principal.


Executar no PowerShell do computador administrativo.


Verificar se a chave de emergência já existe:

```text
Test-Path "$env:USERPROFILE\.ssh\vm_emergency_ed25519"
```

Caso retorne True, não sobrescrever a chave existente.


Gerar a chave de emergência:

```text
ssh-keygen -t ed25519 -a 100 -C "vm-admin-emergency" -f "$env:USERPROFILE\.ssh\vm_emergency_ed25519"
```

Configurar obrigatoriamente uma passphrase forte.

Utilizar uma passphrase diferente da chave principal.


Arquivos gerados:

vm_emergency_ed25519
vm_emergency_ed25519.pub


Validar a fingerprint da nova chave:

```text
ssh-keygen -lf "$env:USERPROFILE\.ssh\vm_emergency_ed25519.pub"
```

Registrar a fingerprint no cofre corporativo.


Confirmar que a chave de emergência possui fingerprint
diferente da chave administrativa principal.


Copiar a chave pública de emergência:

```text
Get-Content "$env:USERPROFILE\.ssh\vm_emergency_ed25519.pub" | Set-Clipboard
```

Nunca copiar ou compartilhar a chave privada
durante o cadastramento no servidor.




## 11. CADASTRO DA CHAVE DE EMERGÊNCIA NA VM


Acessar a VM utilizando a chave administrativa atual:

```text
ssh -o IdentitiesOnly=yes -i "$env:USERPROFILE\.ssh\vm_admin_ed25519" adminvm@192.0.2.10
```

Executar as próximas etapas no terminal Linux.


Confirmar o usuário conectado:

```text
whoami
```

Resultado esperado:

adminvm


Verificar o diretório home:

```text
echo "$HOME"
```

Resultado esperado:

/home/adminvm


Verificar as permissões existentes:

```text
ls -ld "$HOME/.ssh"

ls -l "$HOME/.ssh/authorized_keys"
```

Fazer backup do arquivo de chaves autorizadas:

```text
cp -a "$HOME/.ssh/authorized_keys" \
"$HOME/.ssh/authorized_keys.bak-$(date +%Y%m%d-%H%M%S)"
```

Editar o arquivo:

```text
nano "$HOME/.ssh/authorized_keys"
```

Preservar todas as chaves atualmente autorizadas.

Adicionar a chave pública de emergência
em uma nova linha.


Modelo esperado:

```text
ssh-ed25519 CHAVE_PUBLICA_PRINCIPAL vm-admin
ssh-ed25519 CHAVE_PUBLICA_EMERGENCIA vm-admin-emergency
```

Substituir os valores ilustrativos
pelas chaves públicas reais.


Não utilizar os textos CHAVE_PUBLICA_PRINCIPAL
ou CHAVE_PUBLICA_EMERGENCIA literalmente.


Não repetir o prefixo ssh-ed25519.

Não adicionar reticências no conteúdo da chave.

Manter cada chave pública em uma única linha.

O comentário de identificação ao final é opcional,
mas recomendado para facilitar a administração.


Salvar o arquivo:

CTRL + O
ENTER
CTRL + X


Garantir as permissões do diretório SSH:

```text
chmod 700 "$HOME/.ssh"
```

Garantir as permissões do arquivo:

```text
chmod 600 "$HOME/.ssh/authorized_keys"
```

Verificar a propriedade dos arquivos:

```text
ls -ld "$HOME/.ssh"

ls -l "$HOME/.ssh/authorized_keys"
```

Resultado esperado para o usuário administrativo adminvm:

Diretório .ssh: adminvm:adminvm - 700
authorized_keys: adminvm:adminvm - 600


As permissões acima são específicas para o usuário
administrativo proprietário do próprio diretório SSH.


Não confundir com usuários restritos de túnel,
cujo authorized_keys pode pertencer ao root
e possuir permissão 644.


Listar as fingerprints autorizadas:

```text
ssh-keygen -lf "$HOME/.ssh/authorized_keys"
```

Resultado esperado:

Fingerprint da chave administrativa principal
Fingerprint da chave administrativa de emergência


Outras chaves administrativas previamente autorizadas
deverão ser preservadas, caso existam.


Não é necessário reiniciar ou recarregar o SSH
após modificar somente o authorized_keys.




## 12. TESTE DA CHAVE DE EMERGÊNCIA


Manter a conexão administrativa original aberta.


Abrir uma nova janela do PowerShell.


Testar o acesso utilizando exclusivamente
a chave de emergência:

```text
ssh -o IdentitiesOnly=yes -i "$env:USERPROFILE\.ssh\vm_emergency_ed25519" adminvm@192.0.2.10
```

Informar a passphrase da chave de emergência.


Resultado esperado:

Acesso administrativo à VM realizado com sucesso.


Validar a identificação do usuário:

```text
whoami
```

Resultado esperado:

adminvm


Validar o hostname:

```text
hostname -f
```

Resultado esperado:

vm.example.com


Validar as permissões administrativas:

```text
sudo -v

sudo whoami
```

Resultado esperado:

root


Consultar os registros de autenticação:

```text
sudo journalctl -u ssh --since "10 minutes ago" --no-pager \
| grep 'Accepted publickey'
```

A fingerprint da autenticação deverá corresponder
à chave de emergência utilizada.


Após validar o acesso, encerrar a sessão de teste:

```text
exit
```

Não considerar a chave de emergência operacional
antes de concluir o teste de acesso e sudo.




## 13. ARMAZENAMENTO DA CHAVE DE EMERGÊNCIA


Após concluir o teste,
armazenar a chave privada de emergência externamente.


Utilizar preferencialmente um cofre corporativo
ou uma unidade externa criptografada.


Não manter a chave de emergência exclusivamente
no computador administrativo principal.


Caso o computador seja perdido ou comprometido,
ambas as chaves poderão ficar indisponíveis
ou ser comprometidas simultaneamente.


Exemplo de estrutura de armazenamento:

BACKUP-SSH/
└── 192.0.2.10/
├── PRINCIPAL/
│   ├── vm_admin_ed25519
│   └── vm_admin_ed25519.pub
└── EMERGENCIA/
├── vm_emergency_ed25519
└── vm_emergency_ed25519.pub


A estrutura acima deverá existir somente
em armazenamento devidamente criptografado.


Preferencialmente manter a chave de emergência
em um local independente da chave principal.


Para armazenar a chave de emergência
em uma unidade externa criptografada:

```text
$DestinoEmergencia = "E:\BACKUP-SSH\192.0.2.10\EMERGENCIA"

New-Item -ItemType Directory -Force -Path $DestinoEmergencia

Copy-Item "$env:USERPROFILE\.ssh\vm_emergency_ed25519" -Destination "$DestinoEmergencia\" -ErrorAction Stop

Copy-Item "$env:USERPROFILE\.ssh\vm_emergency_ed25519.pub" -Destination "$DestinoEmergencia\" -ErrorAction Stop
```

Comparar os hashes:

```text
$Original = (Get-FileHash -Algorithm SHA256 "$env:USERPROFILE\.ssh\vm_emergency_ed25519").Hash

$Backup = (Get-FileHash -Algorithm SHA256 "$DestinoEmergencia\vm_emergency_ed25519").Hash

if ($Original -eq $Backup) {
    Write-Host "SUCESSO: Backup da chave de emergencia validado." -ForegroundColor Green
} else {
    Write-Host "ERRO: Divergencia no backup." -ForegroundColor Red
}
```

Validar a fingerprint da chave pública armazenada:

```text
ssh-keygen -lf "$DestinoEmergencia\vm_emergency_ed25519.pub"
```

Confirmar que a chave de emergência pode ser recuperada
e utilizada a partir do armazenamento externo.


Após validar a recuperação,
poderá ser removida a cópia local da chave privada
de emergência para evitar seu uso cotidiano.


Não remover a chave local antes de confirmar
a existência de uma cópia externa funcional.


Remoção opcional da cópia local:

```text
Remove-Item -LiteralPath "$env:USERPROFILE\.ssh\vm_emergency_ed25519" -Confirm
```

A remoção acima não garante apagamento forense
dos dados em SSDs ou outros dispositivos.

Utilizar armazenamento criptografado também
no computador administrativo.


A chave pública poderá permanecer no computador.

Não remover a chave administrativa principal.




## 14. RECUPERAÇÃO DA CHAVE APÓS FORMATAÇÃO DO COMPUTADOR


Caso o computador administrativo seja formatado,
substituído ou apresente falha de armazenamento,
recuperar a chave privada do backup seguro.


Executar no PowerShell do novo computador.


Verificar se o cliente OpenSSH está instalado:

```text
Get-Command ssh

Get-Command ssh-keygen
```

Caso não esteja instalado,
executar o PowerShell como administrador:

```text
Add-WindowsCapability -Online -Name OpenSSH.Client~~~~0.0.1.0
```

Criar o diretório SSH:

```text
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.ssh"
```

Acessar o armazenamento seguro.

Exemplo considerando unidade externa criptografada:

```text
$Origem = "E:\BACKUP-SSH\192.0.2.10"
```

Verificar se já existe uma chave com o mesmo nome:

```text
Test-Path "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Caso retorne True, não sobrescrever a chave
sem verificar sua finalidade.


Recuperar a chave privada somente se o destino
ainda não existir:

```text
$Chave = "$env:USERPROFILE\.ssh\vm_admin_ed25519"

if (Test-Path $Chave) {
    Write-Host "ATENCAO: Ja existe uma chave neste caminho." -ForegroundColor Yellow
} else {
    Copy-Item "$Origem\vm_admin_ed25519" -Destination $Chave -ErrorAction Stop
}
```

Recuperar a chave pública, caso ainda não exista:

```text
if (-not (Test-Path "$Chave.pub")) {
    Copy-Item "$Origem\vm_admin_ed25519.pub" -Destination "$Chave.pub" -ErrorAction Stop
}
```

Não substituir automaticamente o arquivo config
ou known_hosts de um computador já utilizado.

Avaliar as configurações existentes antes de mesclar
ou recuperar esses arquivos.




## 15. PROTEÇÃO DAS PERMISSÕES DA CHAVE NO WINDOWS


O OpenSSH poderá recusar uma chave privada
que possua permissões excessivas no Windows.


Verificar as permissões atuais:

```text
icacls "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Caso seja necessário corrigir as permissões,
utilizar o procedimento abaixo.


Definir a chave privada:

```text
$Chave = "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Identificar o usuário Windows atual:

```text
$Usuario = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
```

Obter as permissões atuais:

```text
$Acl = Get-Acl -LiteralPath $Chave
```

Definir o usuário atual como proprietário:

```text
$Conta = New-Object System.Security.Principal.NTAccount -ArgumentList $Usuario

$Acl.SetOwner($Conta)
```

Desabilitar a herança e remover permissões herdadas:

```text
$Acl.SetAccessRuleProtection($true, $false)
```

Remover as permissões explícitas existentes
da chave privada:

```text
foreach ($RegraExistente in @($Acl.Access)) {
    $Acl.RemoveAccessRuleSpecific($RegraExistente)
}
```

Conceder controle total ao usuário atual:

```text
$Regra = New-Object System.Security.AccessControl.FileSystemAccessRule -ArgumentList $Usuario, "FullControl", "Allow"

$Acl.AddAccessRule($Regra)
```

Aplicar as permissões:

```text
Set-Acl -LiteralPath $Chave -AclObject $Acl
```

Verificar as permissões finais:

```text
icacls $Chave
```

O procedimento acima deverá ser aplicado somente
ao arquivo da chave privada do próprio usuário.

Não aplicar recursivamente em outros diretórios
ou arquivos corporativos.


Caso seja apresentado erro de acesso,
verificar a propriedade do arquivo e a política
de segurança do computador antes de prosseguir.




## 16. VALIDAÇÃO DA CHAVE RECUPERADA


Consultar a fingerprint da chave pública:

```text
ssh-keygen -lf "$env:USERPROFILE\.ssh\vm_admin_ed25519.pub"
```

Comparar com a fingerprint registrada no cofre.


Validar a chave privada:

```text
ssh-keygen -y -f "$env:USERPROFILE\.ssh\vm_admin_ed25519"
```

Informar a passphrase da chave privada.


Testar o acesso à VM:

```text
ssh -o IdentitiesOnly=yes -i "$env:USERPROFILE\.ssh\vm_admin_ed25519" adminvm@192.0.2.10
```

Caso seja a primeira conexão do novo computador,
o OpenSSH poderá solicitar a confirmação
da identidade do servidor.


Exemplo:

Are you sure you want to continue connecting?


Não confirmar automaticamente.

Comparar a fingerprint apresentada com a fingerprint
do servidor registrada na documentação interna.


Para consultar a fingerprint oficial do servidor,
utilizar outra conexão administrativa confiável
ou o console VMware:

```text
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Comparar a fingerprint considerando o mesmo tipo
de chave de host apresentado pelo cliente.


Após confirmar a identidade do servidor,
autorizar a conexão.


Validar o acesso administrativo:

```text
whoami

hostname -f

sudo whoami
```

Resultado esperado:

adminvm
vm.example.com
root


Não será necessário cadastrar novamente
a chave pública na VM, desde que ela permaneça
autorizada no servidor.




## 17. RECUPERAÇÃO UTILIZANDO A CHAVE DE EMERGÊNCIA


Caso a chave administrativa principal tenha sido
perdida, comprometida ou revogada,
recuperar a chave privada de emergência.


Obter o arquivo no armazenamento seguro:

vm_emergency_ed25519


Recuperar o arquivo para o diretório SSH do Windows.

Garantir as permissões conforme a etapa anterior,
substituindo o nome da chave quando necessário.


Conectar à VM:

```text
ssh -o IdentitiesOnly=yes -i "$env:USERPROFILE\.ssh\vm_emergency_ed25519" adminvm@192.0.2.10
```

Informar a passphrase de emergência.


Validar o acesso:

```text
whoami

sudo whoami
```

Resultado esperado:

adminvm
root


Após recuperar o acesso,
gerar um novo par de chaves administrativas.


Não reutilizar uma chave considerada comprometida.




## 18. GERAÇÃO DE UMA NOVA CHAVE ADMINISTRATIVA


Executar no PowerShell do computador administrativo.


Definir um nome diferente da chave anterior,
evitando sobrescrever arquivos existentes:

```text
$NovaChave = "$env:USERPROFILE\.ssh\vm_admin_ed25519_nova"
```

Verificar se o arquivo já existe:

```text
Test-Path $NovaChave
```

Caso retorne False, gerar a nova chave:

```text
ssh-keygen -t ed25519 -a 100 -C "vm-admin-admin-nova" -f $NovaChave
```

Configurar uma passphrase forte e exclusiva.


Consultar a fingerprint:

```text
ssh-keygen -lf "$NovaChave.pub"
```

Copiar a chave pública:

```text
Get-Content "$NovaChave.pub" | Set-Clipboard
```

Utilizando a conexão de emergência,
executar na VM:

```text
cp -a "$HOME/.ssh/authorized_keys" \
"$HOME/.ssh/authorized_keys.bak-$(date +%Y%m%d-%H%M%S)"
```

Editar o arquivo:

```text
nano "$HOME/.ssh/authorized_keys"
```

Adicionar a nova chave pública em uma linha separada.

Preservar a chave de emergência.

Caso a chave anterior não esteja comprometida,
preservá-la temporariamente durante os testes.


Caso exista suspeita de comprometimento,
revogar a chave afetada o quanto antes,
utilizando o acesso de emergência já validado.


Garantir as permissões:

```text
chmod 700 "$HOME/.ssh"

chmod 600 "$HOME/.ssh/authorized_keys"
```

Validar as fingerprints cadastradas:

```text
ssh-keygen -lf "$HOME/.ssh/authorized_keys"
```

Abrir uma nova janela do PowerShell.

Testar a nova chave administrativa:

```text
ssh -o IdentitiesOnly=yes -i "$env:USERPROFILE\.ssh\vm_admin_ed25519_nova" adminvm@192.0.2.10
```

Validar o acesso administrativo:

```text
whoami

sudo whoami
```

Resultado esperado:

adminvm
root


Após concluir o teste,
realizar o backup seguro da nova chave.


Atualizar as configurações dos clientes SSH,
SCP, VS Code, DBeaver ou demais ferramentas
que utilizavam a chave administrativa anterior.




## 19. REVOGAÇÃO DE UMA CHAVE ADMINISTRATIVA


A exclusão da chave privada do computador
não revoga sua autorização no servidor.


Para revogar uma chave,
remover a chave pública correspondente
do arquivo authorized_keys.


Situações que exigem revogação:

Roubo do computador
Suspeita de comprometimento
Compartilhamento indevido da chave privada
Desligamento de um administrador
Substituição definitiva da chave
Exposição acidental das credenciais


Antes de remover uma chave,
confirmar que existe outro acesso administrativo
funcional e previamente testado.


Listar as chaves autorizadas:

```text
ssh-keygen -lf "$HOME/.ssh/authorized_keys"
```

Identificar a fingerprint da chave comprometida.


Fazer backup do arquivo atual:

```text
cp -a "$HOME/.ssh/authorized_keys" \
"$HOME/.ssh/authorized_keys.bak-$(date +%Y%m%d-%H%M%S)"
```

Editar o arquivo:

```text
nano "$HOME/.ssh/authorized_keys"
```

Remover exclusivamente a linha correspondente
à chave que deverá ser revogada.


Preservar as demais chaves autorizadas.

Preservar a chave de emergência.


Salvar o arquivo.

Validar novamente:

```text
ssh-keygen -lf "$HOME/.ssh/authorized_keys"
```

Confirmar que a fingerprint revogada
não aparece mais entre as chaves autorizadas.


A revogação será aplicada às novas autenticações.

Não é necessário reiniciar ou recarregar o SSH.


Caso existam outros mecanismos de autorização,
verificar também os caminhos adicionais configurados:

```text
sudo sshd -T \
-C user=adminvm,host=localhost,addr=127.0.0.1 \
| grep -E '^(authorizedkeysfile|authorizedkeyscommand|trustedusercakeys)'
```

Verificar se a chave revogada não está autorizada
por outros arquivos ou mecanismos existentes.


As sessões SSH já estabelecidas não são encerradas
automaticamente pela remoção da chave pública.




## 20. AUDITORIA APÓS COMPROMETIMENTO DE UMA CHAVE


Caso exista suspeita de acesso indevido,
consultar os registros de autenticação SSH.


Consultar os acessos das últimas 24 horas:

```text
sudo journalctl -u ssh --since "24 hours ago" --no-pager
```

Consultar os acessos dos últimos sete dias:

```text
sudo journalctl -u ssh --since "7 days ago" --no-pager
```

Consultar as autenticações realizadas com sucesso:

```text
sudo journalctl -u ssh --since "30 days ago" --no-pager \
| grep 'Accepted publickey'
```

Filtrar os acessos do usuário administrativo:

```text
sudo journalctl -u ssh --since "30 days ago" --no-pager \
| grep 'Accepted publickey' \
| grep 'for adminvm '
```

Buscar especificamente a fingerprint comprometida:

```text
sudo journalctl -u ssh --since "30 days ago" --no-pager \
| grep -F 'SHA256:FINGERPRINT_DA_CHAVE_COMPROMETIDA'
```

Substituir SHA256:FINGERPRINT_DA_CHAVE_COMPROMETIDA
pela identificação real da chave.


Verificar os usuários conectados:

```text
who -a

w
```

Consultar o histórico de sessões:

```text
last -ai | head -n 50
```

Verificar os processos SSH existentes:

```text
sudo ps -eo pid,ppid,user,lstart,args \
| grep '[s]shd:'
```

Verificar as conexões SSH estabelecidas:

```text
sudo ss -tnp state established '( sport = :22 )'
```

Verificar a situação do Fail2Ban:

```text
sudo fail2ban-client status sshd
```

Identificar individualmente as sessões suspeitas
antes de realizar qualquer encerramento.


Não utilizar pkill indiscriminadamente
contra todos os processos do usuário adminvm.

O usuário adminvm poderá executar aplicações,
serviços PM2 e outros processos de produção.


Caso seja necessário encerrar uma sessão suspeita,
identificar o PID específico do processo SSH,
preservando a conexão administrativa legítima.


Exemplo:

sudo kill -TERM PID_DA_SESSAO_SUSPEITA


O comando acima deverá ser utilizado somente
após confirmar o processo correto.


Caso uma chave administrativa com acesso sudo
tenha sido utilizada por terceiros,
considerar um possível comprometimento integral da VM.


A simples revogação da chave poderá não ser suficiente.


Avaliar também:

Novos usuários Linux
Alterações em authorized_keys
Alterações no sudoers
Alterações nas configurações SSH
Serviços desconhecidos
Processos desconhecidos
Tarefas agendadas
Credenciais PostgreSQL
Tokens de aplicações
Credenciais SMTP
Credenciais Rclone
Credenciais de backup
Chaves de criptografia
Segredos de aplicações
Integridade dos arquivos do sistema


Preservar os registros necessários à investigação.

Avaliar a rotação de credenciais potencialmente expostas.

Em caso de comprometimento confirmado,
avaliar isolamento e reconstrução segura da VM.




## 21. RECUPERAÇÃO PELO CONSOLE DO VMWARE


Caso todas as chaves administrativas estejam
indisponíveis, utilizar o console do hypervisor.


Acessar o ambiente VMware.

Selecionar a máquina virtual correspondente.

Abrir o console da VM.


O console VMware permite interação direta
com o sistema operacional da máquina virtual.

As restrições de autenticação do OpenSSH
não bloqueiam automaticamente o login local
pelo console do sistema operacional.


Informar o usuário administrativo Linux:

adminvm


Informar a senha local do usuário.

A senha local do Linux é independente
da passphrase da chave SSH.


Este procedimento depende da existência
de uma conta Linux válida, com senha funcional,
e das políticas locais de autenticação.


Após realizar o login pelo console,
verificar o usuário conectado:

```text
whoami
```

Validar as permissões administrativas:

```text
sudo whoami
```

Resultado esperado:

root


Fazer backup do authorized_keys:

```text
cp -a "$HOME/.ssh/authorized_keys" \
"$HOME/.ssh/authorized_keys.bak-$(date +%Y%m%d-%H%M%S)"
```

Editar as chaves autorizadas:

```text
nano "$HOME/.ssh/authorized_keys"
```

Cadastrar uma nova chave pública administrativa
previamente gerada em um computador confiável.


Preservar as chaves legítimas.

Remover as chaves comprometidas, caso necessário.


Garantir as permissões:

```text
chmod 700 "$HOME/.ssh"

chmod 600 "$HOME/.ssh/authorized_keys"
```

Validar as fingerprints:

```text
ssh-keygen -lf "$HOME/.ssh/authorized_keys"
```

Testar uma nova conexão SSH pelo Windows:

```text
ssh -o IdentitiesOnly=yes -i "$env:USERPROFILE\.ssh\vm_admin_ed25519_nova" adminvm@192.0.2.10
```

Não encerrar o console VMware
antes de confirmar que a conexão SSH foi recuperada.


Não é necessário habilitar autenticação SSH por senha.

Não é necessário habilitar login SSH como root.

Não é necessário desabilitar o firewall.

Não é necessário desabilitar o Fail2Ban.

Não é necessário reiniciar a VM
quando o login local pelo console estiver disponível.




## 22. RECUPERAÇÃO SEM CHAVES E SEM SENHA LOCAL


Caso nenhuma chave esteja disponível
e a senha local do usuário também tenha sido perdida,
será necessário utilizar um procedimento
de recuperação do sistema operacional.


Possibilidades:

Modo de recuperação do Debian ou Ubuntu
Console do hypervisor
GRUB em modo de recuperação
Mídia de recuperação do sistema operacional
Restauração de uma cópia de segurança da VM


Esses procedimentos poderão exigir
a reinicialização da máquina virtual.

Poderão provocar indisponibilidade temporária
das aplicações e bancos de dados.


A recuperação dependerá também de:

Permissões administrativas no VMware
Configurações de segurança do GRUB
Criptografia do disco da VM
Disponibilidade das chaves de recuperação
Política de acesso do sistema operacional


Não realizar procedimentos de recuperação pelo GRUB
em uma VM de produção sem avaliar previamente
os impactos e a necessidade de uma janela de manutenção.


O acesso ao console VMware deverá ser mantido
como uma camada independente de recuperação.




## 23. BACKUP DAS CONFIGURAÇÕES SSH DO SERVIDOR


Além das chaves privadas armazenadas externamente,
recomenda-se realizar backup das configurações SSH
utilizadas no servidor.


Executar na VM:

```text
BACKUP_SSH="/root/backups/ssh-$(date +%Y%m%d-%H%M%S)"
```

Criar o diretório protegido:

```text
sudo install -d -o root -g root -m 700 "$BACKUP_SSH"
```

Copiar a configuração principal:

```text
sudo cp -a /etc/ssh/sshd_config "$BACKUP_SSH/"
```

Copiar as configurações complementares:

```text
sudo cp -a /etc/ssh/sshd_config.d "$BACKUP_SSH/"
```

Copiar as chaves autorizadas do usuário administrativo:

```text
sudo cp -a /home/adminvm/.ssh/authorized_keys \
"$BACKUP_SSH/adminvm-authorized_keys"
```

Registrar a configuração efetiva do SSH:

```text
sudo sh -c 'sshd -T > "$1/sshd-effective-config.txt"' sh "$BACKUP_SSH"
```

Registrar as fingerprints das chaves autorizadas:

```text
sudo sh -c 'ssh-keygen -lf /home/adminvm/.ssh/authorized_keys > "$1/adminvm-authorized-keys-fingerprints.txt"' sh "$BACKUP_SSH"
```

Registrar a fingerprint pública do servidor:

```text
sudo sh -c 'ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub > "$1/server-host-fingerprint.txt"' sh "$BACKUP_SSH"
```

Garantir que o diretório pertença ao root:

```text
sudo chown -R root:root "$BACKUP_SSH"
```

Garantir as permissões dos diretórios:

```text
sudo find "$BACKUP_SSH" -type d -exec chmod 700 {} \;
```

Garantir as permissões dos arquivos:

```text
sudo find "$BACKUP_SSH" -type f -exec chmod 600 {} \;
```

Verificar o conteúdo:

```text
sudo ls -lah "$BACKUP_SSH"
```

Este backup contém as configurações de autenticação
e as chaves públicas autorizadas.

Ele não contém necessariamente as chaves privadas
de host utilizadas para identificar o servidor.

O backup das chaves privadas de host deverá seguir
uma política específica de recuperação da VM.


O backup local não substitui
uma cópia externa das configurações.


Avaliar a inclusão deste diretório em uma rotina
de backup externo criptografado e autorizada.


O sistema vm-backup existente realiza backup
dos bancos de dados e storages configurados.

Ele não inclui automaticamente este diretório
nem as chaves privadas dos computadores Windows.




## 24. VALIDAÇÃO DO HARDENING APÓS O PROCEDIMENTO


Verificar a sintaxe das configurações SSH:

```text
sudo sshd -t && echo "Configuracao SSH valida"
```

Verificar os parâmetros efetivos do usuário administrativo:

```text
sudo sshd -T \
-C user=adminvm,host=localhost,addr=127.0.0.1 \
| grep -E '^(pubkeyauthentication|passwordauthentication|kbdinteractiveauthentication|permitemptypasswords|permitrootlogin|maxauthtries|logingracetime|maxstartups|loglevel)'
```

Resultado esperado:

pubkeyauthentication yes
passwordauthentication no
kbdinteractiveauthentication no
permitemptypasswords no
permitrootlogin no
maxauthtries 3
logingracetime 30
maxstartups 10:30:60
loglevel VERBOSE


Verificar o serviço SSH:

```text
sudo systemctl status ssh --no-pager
```

Verificar o Fail2Ban:

```text
sudo fail2ban-client status sshd
```

Verificar o firewall:

```text
sudo ufw status verbose
```

Verificar as chaves administrativas autorizadas:

```text
ssh-keygen -lf "$HOME/.ssh/authorized_keys"
```

Confirmar que existem pelo menos duas formas
independentes de acesso administrativo.

Exemplo:

Chave SSH principal
Chave SSH de emergência


Confirmar também a disponibilidade do console VMware.




## 25. TESTES PERIÓDICOS DE RECUPERAÇÃO


Recomenda-se realizar testes trimestrais
de recuperação administrativa.


Periodicidade sugerida:

A cada 90 dias.


Verificar:

Existência do backup da chave principal
Integridade do backup da chave principal
Existência da chave de emergência
Integridade do backup da chave de emergência
Disponibilidade das passphrases
Acesso ao cofre corporativo
Acesso ao armazenamento criptografado
Acesso ao console VMware
Validade da senha administrativa Linux
Disponibilidade das chaves de recuperação do armazenamento
Fingerprints das chaves autorizadas
Funcionamento do acesso SSH
Funcionamento do sudo
Preservação do hardening


Realizar um teste de conexão utilizando
a chave recuperada diretamente do armazenamento seguro.


Não considerar a existência do arquivo de backup
como garantia de recuperação.

O backup deverá ser validado por meio
de um teste real de autenticação.


Registrar a data do último teste.

Registrar o responsável pelo teste.

Registrar o resultado obtido.

Corrigir imediatamente eventuais falhas identificadas.


Atualizar os backups sempre que houver:

Geração de uma nova chave administrativa
Alteração da passphrase
Revogação de uma chave
Substituição da chave de emergência
Alterações relevantes na configuração SSH




## 26. CAMADAS DE RECUPERAÇÃO ADMINISTRATIVA


CAMADA 01 - CHAVE ADMINISTRATIVA PRINCIPAL

Utilizada no computador administrativo.

Protegida por passphrase.

Utilizada nas atividades diárias.


CAMADA 02 - BACKUP DA CHAVE PRINCIPAL

Cópia da chave administrativa original.

Armazenada externamente e de forma criptografada.

Utilizada em caso de formatação, exclusão acidental
ou perda do arquivo original.


CAMADA 03 - CHAVE ADMINISTRATIVA DE EMERGÊNCIA

Par de chaves independente.

Protegida por passphrase exclusiva.

Cadastrada previamente no servidor.

Armazenada em local seguro.

Utilizada caso a chave principal precise
ser revogada ou substituída.


CAMADA 04 - CONSOLE DO VMWARE

Recuperação independente do serviço SSH.

Utilização da autenticação local do Linux.

Possibilidade de cadastrar novas chaves públicas.


CAMADA 05 - RECUPERAÇÃO DO SISTEMA OPERACIONAL

Utilizada somente quando os demais mecanismos
de recuperação estiverem indisponíveis.

Poderá exigir reinicialização e manutenção da VM.




## 27. RESULTADO FINAL ESPERADO


Chave administrativa principal identificada
Fingerprint da chave principal registrada
Chave privada protegida por passphrase
Backup externo da chave privada principal
Backup externo da chave pública principal
Armazenamento criptografado das credenciais
Integridade dos backups validada por SHA-256
Chave administrativa de emergência criada
Chave de emergência independente da principal
Passphrase exclusiva para a chave de emergência
Chave pública de emergência cadastrada na VM
Backup externo da chave privada de emergência
Teste real de autenticação administrativa
Teste das permissões sudo
Procedimento de recuperação após formatação
Procedimento de recuperação após perda da chave
Procedimento de substituição de chave administrativa
Procedimento de revogação de chave comprometida
Procedimento de auditoria de acessos SSH
Procedimento de recuperação pelo console VMware
Backup das configurações SSH do servidor
Testes periódicos de recuperação
Preservação da autenticação por chave pública
Preservação do bloqueio de autenticação SSH por senha
Preservação do bloqueio de login SSH como root
Preservação do firewall UFW
Preservação do Fail2Ban
Preservação do hardening da VM
Preservação das aplicações existentes
Preservação dos usuários restritos de banco de dados
Preservação do sistema de backup automatizado
Sem necessidade de modificar o PostgreSQL
Sem necessidade de expor novas portas
Sem necessidade de reiniciar o serviço SSH
Sem necessidade de reiniciar a VM durante
a implantação normal deste procedimento




## 28. CONSIDERAÇÕES DE SEGURANÇA


Nunca compartilhar chaves privadas administrativas.

Nunca compartilhar a passphrase por email
ou aplicativos de mensagens.

Nunca armazenar chaves privadas em repositórios Git.

Nunca armazenar chaves privadas desprotegidas
em serviços de armazenamento em nuvem.

Nunca manter a única cópia da chave de recuperação
dentro da própria VM que depende dela.

Nunca utilizar a mesma chave privada administrativa
para disponibilizar acesso a colaboradores.

Nunca utilizar uma chave administrativa
como chave de acesso exclusivo ao banco de dados.

Nunca conceder acesso administrativo à VM
para usuários que necessitam somente do PostgreSQL.

Nunca desabilitar o hardening apenas para recuperar
o acesso administrativo.

Nunca habilitar autenticação SSH por senha
como mecanismo permanente de recuperação.

Nunca remover todas as chaves autorizadas
sem possuir outro acesso administrativo funcional.

Nunca sobrescrever chaves existentes
sem verificar sua finalidade.

Nunca encerrar a sessão administrativa original
antes de validar uma nova chave.

Nunca confiar automaticamente em uma fingerprint
de servidor diferente da previamente registrada.

Nunca realizar testes destrutivos no servidor
apenas para validar o acesso administrativo.


Utilizar chaves ED25519 individuais.

Utilizar passphrases fortes e exclusivas.

Utilizar armazenamento externo criptografado.

Manter pelo menos uma chave independente de emergência.

Manter a senha administrativa Linux em cofre seguro.

Manter o acesso ao VMware devidamente protegido.

Utilizar autenticação multifator nos cofres
e serviços de armazenamento, quando disponível.

Registrar as fingerprints das chaves administrativas.

Registrar a fingerprint pública do servidor SSH.

Revisar periodicamente as chaves autorizadas.

Remover chaves administrativas que não sejam
mais necessárias.

Revogar imediatamente chaves comprometidas.

Realizar testes periódicos de recuperação.

Atualizar os backups após alterações de passphrase.

Manter mecanismos de recuperação independentes.


A perda de uma chave privada não permite
sua recuperação através da chave pública.

A perda da passphrase não pode ser resolvida
simplesmente consultando o servidor SSH.

O backup da chave principal permite recuperar
o mesmo acesso anteriormente autorizado.

A chave de emergência permite recuperar o acesso
mesmo quando a chave principal precisar ser revogada.

O console VMware permite recuperação independente
da disponibilidade do serviço SSH.

A segurança do ambiente depende também
da proteção do computador administrativo.

Uma chave administrativa comprometida
poderá conceder controle integral sobre a VM.

A recuperação de acesso não deverá comprometer
os mecanismos de segurança existentes.
