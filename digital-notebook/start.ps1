$ErrorActionPreference='Stop'
$root=Split-Path -Parent $MyInvocation.MyCommand.Path
$backend=Join-Path $root 'backend'
$frontend=Join-Path $root 'frontend'
$venv=Join-Path $backend '.venv'
$python=Join-Path $venv 'Scripts\python.exe'
if(!(Test-Path $python)){python -m venv $venv}
& $python -m pip install -r (Join-Path $backend 'requirements.txt')
if(!(Test-Path (Join-Path $frontend 'node_modules'))){Push-Location $frontend;npm install;Pop-Location}
Start-Process -FilePath $python -ArgumentList '-m','uvicorn','app.main:app','--reload','--port','8000' -WorkingDirectory $backend -WindowStyle Hidden
Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','dev','--','--host','0.0.0.0' -WorkingDirectory $frontend -WindowStyle Hidden
Write-Host 'Stillnote is starting at http://localhost:5173'
