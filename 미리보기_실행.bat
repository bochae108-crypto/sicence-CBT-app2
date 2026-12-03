@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  JY의 우주과학 연구실 미리보기 서버를 켰어요.
echo  크롬에서 http://localhost:8000 이 열려요.
echo  이 창을 닫으면 서버가 꺼져요.
echo.
start "" chrome "http://localhost:8000/index.html"
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 8000 --bind 127.0.0.1
) else (
  py -m http.server 8000 --bind 127.0.0.1
)
pause
