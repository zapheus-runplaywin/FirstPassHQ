#!/bin/bash
# Starts the static servers for the PDF screenshots if they aren't up.
up(){ curl -s -o /dev/null -m 2 http://127.0.0.1:$2/ || (nohup python3 /tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/shots/serve.py $1 $2 > /dev/null 2>&1 &); }
up /home/user/FirstPassHQ/e2e/web-build 8099
up /tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/web-thunder 8101; up /tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/web-warriors 8102; up /tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/web-generic 8103
up /tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/web-warriors-nb 8104; up /tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad/pdf/web-generic-nb 8105
sleep 1 2>/dev/null || true
for p in 8099 8101 8102 8103 8104 8105; do curl -s -o /dev/null -m 3 -w "$p %{http_code}\n" http://127.0.0.1:$p/; done
