@echo off
setlocal
set "entry=%~dp0www\index.html"
set "edge=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%edge%" set "edge=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if exist "%edge%" (
  start "" "%edge%" "file:///%entry:\=/%"
) else (
  start "" "%~dp0www\index.html"
)
