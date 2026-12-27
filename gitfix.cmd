@echo off
cd /d "C:\Users\Don Verlaine\Documents\proxypower"
$ErrorActionPreference='SilentlyContinue'
git add -A
git -c user.name="spike-bot" -c user.email="bot@donverlaine.local" commit -m "campaign.yml spike defaults + test artifacts"
git push origin main --force
exit
