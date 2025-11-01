@echo off
echo Setting AWS credentials for server...

set AWS_ACCESS_KEY_ID=AKIAV46TBWKUVNIY7IUR
set AWS_SECRET_ACCESS_KEY=%AWS_SECRET_ACCESS_KEY%
set AWS_DEFAULT_REGION=us-east-1

echo Starting Multi-AI server with AWS credentials...
node server.js