@echo off
title GitHub Universal Push (sarang-cmd)

:: Check if this folder is already linked to a valid sarang-cmd repo
git remote get-url origin 2>nul | findstr /C:"sarang-cmd/" >nul
if %errorlevel% equ 0 (
    echo [1/4] Existing GitHub connection detected.
    goto :commit_and_push
)

:setup
echo [1/4] Setting up Git for sarang-cmd...
set /p is_sha256="Was this GitHub repo created with SHA-256? (y/n - choose 'y' if unsure/new): "

if not exist ".git" (
    if /i "%is_sha256%"=="y" (
        git init --object-format=sha256
    ) else (
        git init
    )
    git branch -M main
)
git remote remove origin >nul 2>&1

echo.
set /p repo_name="Enter ONLY the repository name (e.g., sarang.bg): "
set gh_host=github.com
set gh_user=sarang-cmd
set repo_url=https://%gh_host%/%gh_user%/%repo_name%.git

git remote add origin %repo_url%
echo Linked to: %repo_url%

echo.
set /p push_bat="Do you want this .bat script itself to be pushed to GitHub? (y/n): "
if /i "%push_bat%"=="n" (
    findstr /x /c:"%~nx0" .gitignore >nul 2>&1 || (
        echo %~nx0>> .gitignore
    )
    echo Added "%~nx0" to .gitignore so it will not be pushed.
)

echo.
set /p has_files="Does this GitHub repo already have existing files like a README? (y/n): "
if /i "%has_files%"=="y" (
    echo Pulling existing files and merging histories...
    git pull origin main --allow-unrelated-histories --no-edit
)

:commit_and_push
echo.
set /p commit_msg="Enter commit message (leave blank for 'Update'): "
if "%commit_msg%"=="" set commit_msg=Update

echo.
echo [2/4] Staging files...
git add .

echo [3/4] Committing changes...
git commit -m "%commit_msg%"

echo [4/4] Pushing to GitHub...
git push -u origin main

echo.
echo Done!
pause
