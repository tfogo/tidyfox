#!/bin/bash
# test-all.sh - Run all test suites and show coverage
#
# Usage: ./scripts/test-all.sh [options]
#   --no-rust      Skip Rust tests
#   --no-coverage  Skip coverage report
#   --quick        Run tests without coverage
#
# Rust coverage uses cargo-llvm-cov from PATH (cargo install cargo-llvm-cov). It finds the
# LLVM tools itself (rustup component add llvm-tools-preview) or uses LLVM_COV and
# LLVM_PROFDATA, which default to Homebrew's LLVM when it is installed.

set -eo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color
BOLD='\033[1m'

# Parse arguments
SKIP_RUST=false
SKIP_COVERAGE=false
QUICK_MODE=false

for arg in "$@"; do
  case $arg in
    --no-rust)
      SKIP_RUST=true
      ;;
    --no-coverage)
      SKIP_COVERAGE=true
      ;;
    --quick)
      QUICK_MODE=true
      SKIP_COVERAGE=true
      ;;
  esac
done

# Track results
VITEST_PASSED=false
RUST_PASSED=false
TOTAL_TESTS=0
TOTAL_PASSED=0

# Rust coverage setup: LLVM_COV/LLVM_PROFDATA default to Homebrew's LLVM if it is installed
LLVM_PREFIX="$(brew --prefix llvm 2>/dev/null || true)"
if [ -z "${LLVM_COV:-}" ] && [ -x "$LLVM_PREFIX/bin/llvm-cov" ]; then
  export LLVM_COV="$LLVM_PREFIX/bin/llvm-cov"
fi
if [ -z "${LLVM_PROFDATA:-}" ] && [ -x "$LLVM_PREFIX/bin/llvm-profdata" ]; then
  export LLVM_PROFDATA="$LLVM_PREFIX/bin/llvm-profdata"
fi

# Check if cargo-llvm-cov is available
HAS_RUST_COVERAGE=false
if command -v cargo-llvm-cov >/dev/null 2>&1; then
  HAS_RUST_COVERAGE=true
fi

echo ""
echo -e "${BOLD}${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BOLD}${CYAN}                    TidyFox Test Suite                      ${NC}"
echo -e "${BOLD}${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo ""

# ============================================
# 1. Frontend Tests (Vitest)
# ============================================
echo -e "${BOLD}${BLUE}┌─────────────────────────────────────────────────────────┐${NC}"
echo -e "${BOLD}${BLUE}│  Frontend Tests (Vitest)                                │${NC}"
echo -e "${BOLD}${BLUE}└─────────────────────────────────────────────────────────┘${NC}"
echo ""

if [ "$SKIP_COVERAGE" = true ]; then
  VITEST_CMD="npm run test:run"
else
  VITEST_CMD="npm run test:coverage"
fi

if $VITEST_CMD 2>&1 | tee /tmp/vitest-output.txt; then
  VITEST_PASSED=true
  echo -e "${GREEN}✓ Frontend tests passed${NC}"
else
  echo -e "${RED}✗ Frontend tests failed${NC}"
fi

# Extract test counts from Vitest output (strip ANSI colour codes first)
VITEST_TESTS=$(sed $'s/\033\\[[0-9;]*m//g' /tmp/vitest-output.txt | grep -E "^ *Tests +" | grep -oE "[0-9]+ passed" | grep -oE "[0-9]+" || echo "0")
TOTAL_TESTS=$((TOTAL_TESTS + VITEST_TESTS))
if [ "$VITEST_PASSED" = true ]; then
  TOTAL_PASSED=$((TOTAL_PASSED + VITEST_TESTS))
fi

echo ""

# ============================================
# 2. Rust Tests
# ============================================
if [ "$SKIP_RUST" = false ]; then
  echo -e "${BOLD}${BLUE}┌─────────────────────────────────────────────────────────┐${NC}"
  echo -e "${BOLD}${BLUE}│  Rust Tests                                             │${NC}"
  echo -e "${BOLD}${BLUE}└─────────────────────────────────────────────────────────┘${NC}"
  echo ""
  
  cd src-tauri
  
  # Use cargo-llvm-cov if available and coverage is enabled
  if [ "$SKIP_COVERAGE" = false ] && [ "$HAS_RUST_COVERAGE" = true ]; then
    echo -e "${CYAN}Running with coverage (cargo-llvm-cov)...${NC}"
    # Run tests and output coverage summary to stdout + generate HTML report
    if cargo llvm-cov --lib 2>&1 | tee /tmp/rust-output.txt; then
      RUST_PASSED=true
      # Also generate HTML report
      cargo llvm-cov --lib --html --output-dir ../coverage-rust --no-run 2>/dev/null || true
      echo -e "${GREEN}✓ Rust tests passed${NC}"
    else
      echo -e "${RED}✗ Rust tests failed${NC}"
    fi
  else
    if cargo test --lib 2>&1 | tee /tmp/rust-output.txt; then
      RUST_PASSED=true
      echo -e "${GREEN}✓ Rust tests passed${NC}"
    else
      echo -e "${RED}✗ Rust tests failed${NC}"
    fi
  fi
  
  # Extract test counts from Rust output
  RUST_TESTS=$(grep -oE "[0-9]+ passed" /tmp/rust-output.txt | grep -oE "[0-9]+" | head -1 || echo "0")
  TOTAL_TESTS=$((TOTAL_TESTS + RUST_TESTS))
  if [ "$RUST_PASSED" = true ]; then
    TOTAL_PASSED=$((TOTAL_PASSED + RUST_TESTS))
  fi
  
  cd ..
  echo ""
fi

# ============================================
# Summary
# ============================================
echo -e "${BOLD}${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BOLD}${CYAN}                       Test Summary                         ${NC}"
echo -e "${BOLD}${CYAN}═══════════════════════════════════════════════════════════${NC}"
echo ""

# Show results table
printf "${BOLD}%-25s %-15s %-10s${NC}\n" "Suite" "Status" "Tests"
echo "─────────────────────────────────────────────────────"

if [ "$VITEST_PASSED" = true ]; then
  printf "%-25s ${GREEN}%-15s${NC} %-10s\n" "Frontend (Vitest)" "✓ Passed" "$VITEST_TESTS"
else
  printf "%-25s ${RED}%-15s${NC} %-10s\n" "Frontend (Vitest)" "✗ Failed" "$VITEST_TESTS"
fi

if [ "$SKIP_RUST" = false ]; then
  if [ "$RUST_PASSED" = true ]; then
    printf "%-25s ${GREEN}%-15s${NC} %-10s\n" "Backend (Rust)" "✓ Passed" "$RUST_TESTS"
  else
    printf "%-25s ${RED}%-15s${NC} %-10s\n" "Backend (Rust)" "✗ Failed" "$RUST_TESTS"
  fi
else
  printf "%-25s ${YELLOW}%-15s${NC} %-10s\n" "Backend (Rust)" "⊘ Skipped" "-"
fi

echo "─────────────────────────────────────────────────────"
printf "${BOLD}%-25s %-15s %-10s${NC}\n" "Total" "" "$TOTAL_TESTS"
echo ""

# ============================================
# Coverage Summary
# ============================================
if [ "$SKIP_COVERAGE" = false ]; then
  echo -e "${BOLD}${CYAN}═══════════════════════════════════════════════════════════${NC}"
  echo -e "${BOLD}${CYAN}                    Coverage Summary                        ${NC}"
  echo -e "${BOLD}${CYAN}═══════════════════════════════════════════════════════════${NC}"
  echo ""
  
  # Frontend coverage (from Vitest output)
  echo -e "${BOLD}Frontend Coverage (Vitest/V8):${NC}"
  grep -A 100 "Coverage report" /tmp/vitest-output.txt | grep -E "^(All files|---|[a-zA-Z])" | head -30 || echo "No coverage data"
  echo ""
  
  echo -e "${YELLOW}📂 Full HTML report: coverage/index.html${NC}"
  echo ""
  
  # Rust coverage
  echo -e "${BOLD}Rust Coverage (cargo-llvm-cov):${NC}"
  if [ "$SKIP_RUST" = false ] && [ "$HAS_RUST_COVERAGE" = true ]; then
    # Extract and show Rust coverage table from output
    echo ""
    grep -E "^(Filename|TOTAL|---)" /tmp/rust-output.txt || echo "  No coverage data"
    echo ""
    echo -e "${YELLOW}📂 Full HTML report: coverage-rust/html/index.html${NC}"
  elif [ "$SKIP_RUST" = true ]; then
    echo -e "  ${YELLOW}Rust tests were skipped${NC}"
  elif [ "$HAS_RUST_COVERAGE" = false ]; then
    echo -e "  ${YELLOW}cargo-llvm-cov not installed. To enable Rust coverage:${NC}"
    echo -e "  ${CYAN}cargo install cargo-llvm-cov${NC}"
    echo -e "  and ${CYAN}rustup component add llvm-tools-preview${NC} (or ${CYAN}brew install llvm${NC})"
  fi
  echo ""
fi

# ============================================
# Final Status
# ============================================
ALL_PASSED=true
if [ "$VITEST_PASSED" = false ]; then ALL_PASSED=false; fi
if [ "$SKIP_RUST" = false ] && [ "$RUST_PASSED" = false ]; then ALL_PASSED=false; fi

echo ""
if [ "$ALL_PASSED" = true ]; then
  echo -e "${GREEN}${BOLD}══════════════════════════════════════════════════════════${NC}"
  echo -e "${GREEN}${BOLD}                    ✓ ALL TESTS PASSED                     ${NC}"
  echo -e "${GREEN}${BOLD}══════════════════════════════════════════════════════════${NC}"
  exit 0
else
  echo -e "${RED}${BOLD}══════════════════════════════════════════════════════════${NC}"
  echo -e "${RED}${BOLD}                    ✗ SOME TESTS FAILED                    ${NC}"
  echo -e "${RED}${BOLD}══════════════════════════════════════════════════════════${NC}"
  exit 1
fi
