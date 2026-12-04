import {
  addDecimal,
  decimalToRawString,
  divDecimal,
  formatDisplayNumber,
  formatExpressionOperand,
  mulDecimal,
  parseDecimal,
  subDecimal,
} from './decimalMath';

export type Operator = '+' | '−' | '×' | '÷';

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  formattedResult: string;
  timestamp: number;
}

export interface CalcState {
  tokens: string[];
  currentInput: string;
  isFreshResult: boolean;
  awaitingOperand: boolean;
  lastOperation: { op: Operator; operand: string } | null;
  completedExpression: string | null;
  error: string | null;
}

export const MAX_INPUT_DIGITS = 15;

export function createInitialState(): CalcState {
  return {
    tokens: [],
    currentInput: '0',
    isFreshResult: false,
    awaitingOperand: false,
    lastOperation: null,
    completedExpression: null,
    error: null,
  };
}

function isOperator(token: string): token is Operator {
  return token === '+' || token === '−' || token === '×' || token === '÷';
}

function countDigits(raw: string): number {
  return raw.replace(/[^0-9]/g, '').length;
}

/**
 * Evaluates a flat token array [operand, op, operand, op, operand...]
 * respecting mathematical operator precedence (× and ÷ before + and −).
 */
export function evaluateTokens(
  tokens: string[]
): { ok: true; value: string } | { ok: false; error: string } {
  if (tokens.length === 0) {
    return { ok: true, value: '0' };
  }

  // Strip any dangling trailing operator defensively
  const cleanTokens = [...tokens];
  if (isOperator(cleanTokens[cleanTokens.length - 1])) {
    cleanTokens.pop();
  }

  if (cleanTokens.length === 0) {
    return { ok: true, value: '0' };
  }

  // Pass 1: Multiplication and Division left-to-right
  const pass1: (ReturnType<typeof parseDecimal> | Operator)[] = [
    parseDecimal(cleanTokens[0]),
  ];

  for (let i = 1; i < cleanTokens.length; i += 2) {
    const op = cleanTokens[i] as Operator;
    const right = parseDecimal(cleanTokens[i + 1] ?? '0');

    if (op === '×' || op === '÷') {
      const left = pass1.pop() as ReturnType<typeof parseDecimal>;
      if (op === '×') {
        pass1.push(mulDecimal(left, right));
      } else {
        const divRes = divDecimal(left, right);
        if (!divRes.ok) {
          return { ok: false, error: divRes.error };
        }
        pass1.push(divRes.value);
      }
    } else {
      pass1.push(op, right);
    }
  }

  // Pass 2: Addition and Subtraction left-to-right
  let acc = pass1[0] as ReturnType<typeof parseDecimal>;
  for (let i = 1; i < pass1.length; i += 2) {
    const op = pass1[i] as Operator;
    const right = pass1[i + 1] as ReturnType<typeof parseDecimal>;
    if (op === '+') {
      acc = addDecimal(acc, right);
    } else if (op === '−') {
      acc = subDecimal(acc, right);
    }
  }

  return { ok: true, value: decimalToRawString(acc) };
}

export function formatTokensExpression(tokens: string[]): string {
  return tokens
    .map((tok, idx) => (isOperator(tok) ? tok : formatExpressionOperand(tok, idx > 0)))
    .join(' ');
}

export function inputDigit(state: CalcState, digit: string): CalcState {
  if (!/^[0-9]$/.test(digit)) return state;

  if (state.error) {
    return {
      ...createInitialState(),
      currentInput: digit,
    };
  }

  if (state.isFreshResult) {
    return {
      ...createInitialState(),
      currentInput: digit,
    };
  }

  if (state.awaitingOperand) {
    const isNegZero = state.currentInput === '-0';
    return {
      ...state,
      currentInput: isNegZero ? `-${digit}` : digit,
      awaitingOperand: false,
      completedExpression: null,
    };
  }

  if (state.currentInput === '0') {
    return {
      ...state,
      currentInput: digit,
    };
  }

  if (state.currentInput === '-0') {
    return {
      ...state,
      currentInput: `-${digit}`,
    };
  }

  if (countDigits(state.currentInput) >= MAX_INPUT_DIGITS) {
    return state;
  }

  return {
    ...state,
    currentInput: `${state.currentInput}${digit}`,
  };
}

export function inputDecimal(state: CalcState): CalcState {
  if (state.error || state.isFreshResult) {
    return {
      ...createInitialState(),
      currentInput: '0.',
    };
  }

  if (state.awaitingOperand) {
    const isNegZero = state.currentInput === '-0';
    return {
      ...state,
      currentInput: isNegZero ? '-0.' : '0.',
      awaitingOperand: false,
      completedExpression: null,
    };
  }

  if (state.currentInput.includes('.')) {
    return state;
  }

  return {
    ...state,
    currentInput: `${state.currentInput}.`,
  };
}

export function pasteNumber(state: CalcState, rawText: string): CalcState | null {
  const cleaned = rawText.trim().replace(/,/g, '').replace(/−/g, '-');
  if (!/^-?\d+(?:\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const normalized = decimalToRawString(parseDecimal(cleaned));

  if (state.error || state.isFreshResult) {
    return {
      ...createInitialState(),
      currentInput: normalized,
    };
  }

  if (state.awaitingOperand) {
    return {
      ...state,
      currentInput: normalized,
      awaitingOperand: false,
      completedExpression: null,
    };
  }

  return {
    ...state,
    currentInput: normalized,
  };
}

export function inputOperator(state: CalcState, op: Operator): CalcState {
  if (state.error) {
    return state;
  }

  // If user pressed '=' and then immediately presses an operator, chain from the result
  if (state.isFreshResult) {
    return {
      tokens: [normalizeTrailingDot(state.currentInput), op],
      currentInput: normalizeTrailingDot(state.currentInput),
      isFreshResult: false,
      awaitingOperand: true,
      lastOperation: null,
      completedExpression: null,
      error: null,
    };
  }

  // Prevent consecutive invalid operators: replace the last pending operator
  if (state.awaitingOperand && state.tokens.length > 0) {
    const updatedTokens = [...state.tokens];
    updatedTokens[updatedTokens.length - 1] = op;
    return {
      ...state,
      tokens: updatedTokens,
      currentInput: state.currentInput === '-0' ? '0' : state.currentInput,
    };
  }

  const committedOperand = normalizeTrailingDot(state.currentInput);
  return {
    ...state,
    tokens: [...state.tokens, committedOperand, op],
    currentInput: committedOperand,
    awaitingOperand: true,
    isFreshResult: false,
    lastOperation: null,
    completedExpression: null,
  };
}

export function toggleSign(state: CalcState): CalcState {
  if (state.error) return state;

  if (state.awaitingOperand) {
    const nextSign = state.currentInput === '-0' ? '0' : '-0';
    return {
      ...state,
      currentInput: nextSign,
      awaitingOperand: false,
    };
  }

  if (state.currentInput === '0' || state.currentInput === '0.') {
    return {
      ...state,
      currentInput: state.currentInput === '0.' ? '-0.' : '-0',
      isFreshResult: false,
      completedExpression: null,
    };
  }

  if (state.currentInput === '-0' || state.currentInput === '-0.') {
    return {
      ...state,
      currentInput: state.currentInput === '-0.' ? '0.' : '0',
      isFreshResult: false,
      completedExpression: null,
    };
  }

  const nextInput = state.currentInput.startsWith('-')
    ? state.currentInput.slice(1)
    : `-${state.currentInput}`;

  return {
    ...state,
    currentInput: nextInput,
    isFreshResult: false,
    completedExpression: state.isFreshResult ? null : state.completedExpression,
  };
}

export function applyPercentage(state: CalcState): CalcState {
  if (state.error) return state;

  const val = parseDecimal(normalizeTrailingDot(state.currentInput));
  const divided = divDecimal(val, { coeff: 100n, exp: 0 });
  if (!divided.ok) {
    return { ...state, error: divided.error };
  }

  const resultStr = decimalToRawString(divided.value);

  return {
    ...state,
    currentInput: resultStr,
    awaitingOperand: false,
    isFreshResult: false,
    completedExpression: state.isFreshResult ? null : state.completedExpression,
  };
}

export function backspace(state: CalcState): CalcState {
  if (state.error) {
    return createInitialState();
  }

  // If an operator was just chosen, pop it so the user can edit the previous operand
  if (state.awaitingOperand && state.tokens.length >= 2) {
    const updatedTokens = state.tokens.slice(0, -1);
    const prevOperand = updatedTokens.pop() ?? '0';
    return {
      ...state,
      tokens: updatedTokens,
      currentInput: prevOperand,
      awaitingOperand: false,
    };
  }

  if (state.isFreshResult) {
    return {
      ...createInitialState(),
    };
  }

  if (state.currentInput === '-0') {
    return { ...state, currentInput: '0' };
  }

  if (
    state.currentInput.length <= 1 ||
    (state.currentInput.startsWith('-') && state.currentInput.length === 2)
  ) {
    return { ...state, currentInput: '0' };
  }

  const trimmed = state.currentInput.slice(0, -1);
  return {
    ...state,
    currentInput: trimmed === '-' ? '0' : trimmed,
  };
}

export function clearEntryOrAll(state: CalcState, forceAll = false): CalcState {
  if (forceAll || state.error || state.isFreshResult) {
    return createInitialState();
  }

  // If actively typing a non-zero number during an expression, C clears just currentInput
  if (state.tokens.length > 0 && !state.awaitingOperand && state.currentInput !== '0') {
    return {
      ...state,
      currentInput: '0',
    };
  }

  return createInitialState();
}

export function shouldShowClearEntry(state: CalcState): boolean {
  if (state.error || state.isFreshResult || state.awaitingOperand) return false;
  if (state.tokens.length > 0) {
    return state.currentInput !== '0';
  }
  return state.currentInput !== '0' && state.currentInput !== '-0';
}

export function evaluateEquals(state: CalcState): {
  nextState: CalcState;
  historyEntry: HistoryItem | null;
} {
  if (state.error) {
    return { nextState: state, historyEntry: null };
  }

  // Repeated '=' after a completed binary calculation
  if (state.isFreshResult && state.lastOperation) {
    const { op, operand } = state.lastOperation;
    const exprTokens = [state.currentInput, op, operand];
    const evalRes = evaluateTokens(exprTokens);
    const exprString = formatTokensExpression(exprTokens);

    if (!evalRes.ok) {
      return {
        nextState: {
          ...createInitialState(),
          completedExpression: `${exprString} =`,
          error: evalRes.error,
        },
        historyEntry: null,
      };
    }

    const formatted = formatDisplayNumber(evalRes.value);
    return {
      nextState: {
        tokens: [],
        currentInput: evalRes.value,
        isFreshResult: true,
        awaitingOperand: false,
        lastOperation: state.lastOperation,
        completedExpression: `${exprString} =`,
        error: null,
      },
      historyEntry: {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        expression: exprString,
        result: evalRes.value,
        formattedResult: formatted,
        timestamp: Date.now(),
      },
    };
  }

  // Single number without operator
  if (state.tokens.length === 0) {
    const normalized = decimalToRawString(parseDecimal(normalizeTrailingDot(state.currentInput)));
    return {
      nextState: {
        ...state,
        currentInput: normalized,
        isFreshResult: true,
      },
      historyEntry: null,
    };
  }

  // If user pressed '=' right after an operator (e.g. "5 + ="), evaluate safely without dangling operator
  const fullTokens = state.awaitingOperand
    ? state.tokens.slice(0, -1)
    : [...state.tokens, normalizeTrailingDot(state.currentInput)];

  if (fullTokens.length === 0) {
    return { nextState: createInitialState(), historyEntry: null };
  }

  const exprString = formatTokensExpression(fullTokens);
  const evalRes = evaluateTokens(fullTokens);

  if (!evalRes.ok) {
    return {
      nextState: {
        ...createInitialState(),
        completedExpression: `${exprString} =`,
        error: evalRes.error,
      },
      historyEntry: null,
    };
  }

  const formatted = formatDisplayNumber(evalRes.value);
  let lastOp: { op: Operator; operand: string } | null = null;
  if (fullTokens.length >= 3) {
    const op = fullTokens[fullTokens.length - 2];
    const operand = fullTokens[fullTokens.length - 1];
    if (isOperator(op)) {
      lastOp = { op, operand };
    }
  }

  const hadBinaryOperation = fullTokens.length >= 3;

  return {
    nextState: {
      tokens: [],
      currentInput: evalRes.value,
      isFreshResult: true,
      awaitingOperand: false,
      lastOperation: lastOp,
      completedExpression: hadBinaryOperation ? `${exprString} =` : null,
      error: null,
    },
    historyEntry: hadBinaryOperation
      ? {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          expression: exprString,
          result: evalRes.value,
          formattedResult: formatted,
          timestamp: Date.now(),
        }
      : null,
  };
}

export function getActiveOperator(state: CalcState): Operator | null {
  if (!state.awaitingOperand || state.tokens.length === 0) return null;
  const last = state.tokens[state.tokens.length - 1];
  return isOperator(last) ? last : null;
}

export function getLiveExpressionDisplay(state: CalcState): string {
  if (state.completedExpression) {
    return state.completedExpression;
  }
  if (state.tokens.length === 0) {
    return '';
  }
  const base = formatTokensExpression(state.tokens);
  if (state.awaitingOperand) {
    return base;
  }
  const currentFmt = formatExpressionOperand(state.currentInput, true);
  return `${base} ${currentFmt}`;
}

export function getLivePreviewResult(state: CalcState): string | null {
  if (state.error || state.isFreshResult || state.awaitingOperand) {
    return null;
  }
  if (state.tokens.length < 2) {
    return null;
  }

  const fullTokens = [...state.tokens, normalizeTrailingDot(state.currentInput)];
  const evalRes = evaluateTokens(fullTokens);
  if (!evalRes.ok) {
    return 'Cannot divide by 0';
  }
  return formatDisplayNumber(evalRes.value);
}

function normalizeTrailingDot(raw: string): string {
  if (raw === '-0' || raw === '-0.') return '0';
  if (raw.endsWith('.')) return raw.slice(0, -1) || '0';
  return raw;
}
