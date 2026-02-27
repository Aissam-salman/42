#!/bin/bash
# Test script for heredoc fd leaks after signal interruption
# Usage: bash test_fd_leaks.sh   OR   make testleaks

PASS=0
FAIL=0
TOTAL=0
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RESET='\033[0m'

cleanup() {
	rm -f /tmp/ms_test_fd_out /tmp/ms_valgrind_out foo fooo
}
trap cleanup EXIT

run_test() {
	local desc="$1"
	local input="$2"
	local max_extra_fds="$3"  # max extra fds beyond inherited (0 = no leak)
	TOTAL=$((TOTAL + 1))

	echo "$input" | valgrind --track-fds=yes ./minishell 2>/tmp/ms_valgrind_out >/dev/null

	# Count "Open file descriptor" lines in valgrind output (each = 1 leaked fd)
	local leaked_fds
	leaked_fds=$(grep -c "Open file descriptor" /tmp/ms_valgrind_out)

	if [ "$leaked_fds" -le "$max_extra_fds" ]; then
		echo -e "  ${GREEN}✅ Test $TOTAL: $desc${RESET} (extra fds: $leaked_fds)"
		PASS=$((PASS + 1))
	else
		echo -e "  ${RED}❌ Test $TOTAL: $desc${RESET} (extra fds: $leaked_fds, max allowed: $max_extra_fds)"
		grep "Open file descriptor" /tmp/ms_valgrind_out | sed 's/^/     /'
		FAIL=$((FAIL + 1))
	fi
}

echo ""
echo "========================================="
echo "   FD LEAK TESTS (heredoc + signals)"
echo "========================================="
echo ""

# --- Basic tests (no heredoc) - baseline ---
echo "--- Baseline (no heredoc) ---"
run_test "echo hello + exit" "echo hello\nexit" 1
run_test "ls + exit" "ls\nexit" 1
run_test "empty input + exit" "\nexit" 0

# --- Heredoc normal completion ---
echo ""
echo "--- Heredoc normal completion ---"
run_test "<< eof with delimiter" "$(printf '<< eof\nhello\neof\nexit')" 1
run_test "<< eof > foo with delimiter" "$(printf '<< eof > foo\nhello\neof\nexit')" 1

# --- Heredoc Ctrl+D (EOF) interruption ---
echo ""
echo "--- Heredoc Ctrl+D (EOF) ---"
# Ctrl+D = close stdin = send EOF. We simulate by piping without the delimiter
run_test "<< eof then EOF (no delim)" "$(printf '<< eof\nhello\n')" 1
run_test "<< eof > foo then EOF" "$(printf '<< eof > foo\nhello\n')" 2

# --- Multiple heredocs ---
echo ""
echo "--- Multiple heredocs ---"
run_test "cat << eof normal" "$(printf 'cat << eof\nhello\neof\nexit')" 1

# --- Redirections without heredoc ---
echo ""
echo "--- Redirections (no heredoc) ---"
run_test "echo hi > foo + exit" "echo hi > foo\nexit" 1
run_test "cat < /dev/null + exit" "cat < /dev/null\nexit" 1

echo ""
echo "========================================="
echo "   Results: $PASS/$TOTAL passed"
if [ "$FAIL" -gt 0 ]; then
	echo -e "   ${RED}$FAIL test(s) FAILED${RESET}"
else
	echo -e "   ${GREEN}All tests passed!${RESET}"
fi
echo "========================================="
echo ""

exit $FAIL
