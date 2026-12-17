param([ValidateSet('app','codex','opencode')][string]$Client = 'app')
$ErrorActionPreference = 'Stop'
$folder = Join-Path $env:USERPROFILE '.devrecall'
$destination = Join-Path $folder "$Client.env"
if (Test-Path -LiteralPath $destination) { throw 'A local key file already exists. Stopping.' }

Write-Host "Project devrecall_project, restricted key for $Client"
Write-Host 'Synthetic DevRecall provisioning check for devrecall_project. No engineering evidence.'
Write-Host 'The app may create this marker once. Agent setup requires the existing marker.'
Write-Host 'Verify access, store the new key privately, and revoke that new key if validation fails.'
if ((Read-Host "Type APPROVE $Client to continue") -cne "APPROVE $Client") { throw 'Cancelled' }

if (!(Test-Path -LiteralPath $folder)) {
  New-Item -ItemType Directory -Path $folder | Out-Null
}
if ((Get-Item -LiteralPath $folder).Attributes -band [IO.FileAttributes]::ReparsePoint) {
  throw 'Expected a private local directory.'
}
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = New-Object Security.AccessControl.DirectorySecurity
$acl.SetOwner($identity)
$acl.SetAccessRuleProtection($true, $false)
$rule = New-Object Security.AccessControl.FileSystemAccessRule($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
$acl.AddAccessRule($rule)
Set-Acl -LiteralPath $folder -AclObject $acl

$secret = Read-Host 'Account-level Geniffy key (masked)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
  [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) |
    node --import tsx apps/provision/main.ts $Client --approved
  if ($LASTEXITCODE -ne 0) { throw 'Provisioning failed.' }
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $secret.Dispose()
}
