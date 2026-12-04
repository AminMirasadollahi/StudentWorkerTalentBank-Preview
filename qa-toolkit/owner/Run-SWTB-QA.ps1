# Windows PowerShell 5.1; nonadmin; exact reviewed package only.
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
if(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'RUN_AS_STANDARD_USER'}
Set-Location -LiteralPath $PSScriptRoot
$manifest=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'manifest.json') -Raw | ConvertFrom-Json
$required=@('contract.mjs','policy.mjs','route-guard.mjs','manager-scenarios.mjs','run.mjs','Run-SWTB-QA.ps1','package.json','package-lock.json')
if($manifest.files.Count -ne $required.Count){throw 'MANIFEST_COUNT_INVALID'}
foreach($name in $required){
 $entry=@($manifest.files | Where-Object {$_.name -ceq $name})
 if($entry.Count -ne 1){throw 'MANIFEST_PATH_INVALID'}
 $f=Join-Path $PSScriptRoot $name
 if((Get-Item -LiteralPath $f).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'REPARSE_REJECTED'}
 if((Get-FileHash -LiteralPath $f -Algorithm SHA256).Hash -ne $entry[0].sha256){throw 'PACKAGE_HASH_MISMATCH'}
}
$node=(Get-Command node.exe -ErrorAction Stop).Source
$npm=(Get-Command npm.cmd -ErrorAction Stop).Source
$version=& $node --version
if($version -notmatch '^v22\.'){throw 'NODE_22_REQUIRED'}
Write-Host 'SWTB QA Pages186 v1.0.5 - isolated browser; no business writes. Login/refresh and discover may initialize internal state.'
Write-Host 'Close older SWTB tabs. No in-flight or unknown assignment/cancellation. Do not submit forms.'
$role=Read-Host 'Choose manager / worker / both [manager]'
if([string]::IsNullOrWhiteSpace($role)){$role='manager'}
if($role -cnotin @('manager','worker','both')){throw 'ROLE_INVALID'}
$mode=Read-Host 'Choose operational / strict [operational]'
if([string]::IsNullOrWhiteSpace($mode)){$mode='operational'}
if($mode -cnotin @('operational','strict')){throw 'MODE_INVALID'}
if((Read-Host 'Type START to confirm the above scope') -cne 'START'){throw 'OWNER_ABORTED'}
$tool=Join-Path $env:LOCALAPPDATA ('SWTB-QA\tool-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tool | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'package.json'),(Join-Path $PSScriptRoot 'package-lock.json') -Destination $tool
$env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD='1'
& $npm ci --prefix $tool --ignore-scripts --no-audit --no-fund
if($LASTEXITCODE -ne 0){throw 'DEPENDENCY_INSTALL_FAILED'}
$env:SWTB_QA_BROWSER_TOOL_DIR=$tool
$pointer=Join-Path $tool 'receipt-pointer.txt'
$env:SWTB_QA_RECEIPT_POINTER=$pointer
& $node (Join-Path $PSScriptRoot 'run.mjs') $mode $role OWNER_CONFIRMED
$code=$LASTEXITCODE
Write-Host ('QA exit code: '+$code)
if(Test-Path -LiteralPath $pointer -PathType Leaf){
 $receipt=Get-Content -LiteralPath $pointer -Raw
 if(Test-Path -LiteralPath $receipt -PathType Leaf){Start-Process explorer.exe -ArgumentList ('/select,"'+$receipt+'"')}
}
if($code -ne 0){Write-Host 'REVIEW_REQUIRED: do not retry blindly or resume affected operations.'}
exit $code
