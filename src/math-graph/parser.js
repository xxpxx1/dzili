const MAX_EXPR_LENGTH = 120;
const MAX_PAREN_DEPTH = 6;

const CONSTANTS = {
  pi: Math.PI,
  e: Math.E
};

const FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  abs: Math.abs,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil
};

const OPERATORS = {
  '+': { prec: 2, assoc: 'L', args: 2, fn: (a, b) => a + b },
  '-': { prec: 2, assoc: 'L', args: 2, fn: (a, b) => a - b },
  '*': { prec: 3, assoc: 'L', args: 2, fn: (a, b) => a * b },
  '/': { prec: 3, assoc: 'L', args: 2, fn: (a, b) => (b === 0 ? NaN : a / b) },
  'u-': { prec: 4, assoc: 'R', args: 1, fn: (a) => -a },
  'u+': { prec: 4, assoc: 'R', args: 1, fn: (a) => a },
  '^': { prec: 5, assoc: 'R', args: 2, fn: (a, b) => Math.pow(a, b) }
};

function tokenize(rawExpr) {
  if (typeof rawExpr !== 'string') throw new Error('Rumus harus berupa teks');
  const expr = rawExpr.replace(/\s+/g, '');
  if (!expr) throw new Error('Rumus kosong');
  if (expr.length > MAX_EXPR_LENGTH) {
    throw new Error(`Rumus maksimal ${MAX_EXPR_LENGTH} karakter`);
  }

  const rawTokens = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    // Angka (integer atau desimal)
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === '.') dotCount++;
        if (dotCount > 1) throw new Error('Format angka desimal tidak valid');
        numStr += expr[i++];
      }
      const numVal = Number(numStr);
      if (!Number.isFinite(numVal)) throw new Error('Angka tidak valid');
      rawTokens.push({ type: 'NUMBER', value: numVal });
      continue;
    }

    // Huruf: fungsi, konstanta, atau variabel (misal: sin, pi, x, a)
    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[a-zA-Z]/.test(expr[i])) {
        ident += expr[i++];
      }
      const lower = ident.toLowerCase();

      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, lower)) {
        rawTokens.push({ type: 'FUNC', value: lower });
      } else if (Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
        rawTokens.push({ type: 'CONST', value: CONSTANTS[lower] });
      } else if (ident.length === 1) {
        rawTokens.push({ type: 'VAR', value: ident });
      } else {
        // Pecah perkalian implisit antar variabel tunggal, misal "ax" -> "a", "x"
        for (const charVar of ident) {
          rawTokens.push({ type: 'VAR', value: charVar });
        }
      }
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }

    if (ch === ')') {
      rawTokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(OPERATORS, ch)) {
      rawTokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    throw new Error(`Karakter tidak dikenali: "${ch}"`);
  }

  // Sisipkan perkalian implisit (misal: 2x, 2(x+1), (x+1)(x-1), a*sin(x))
  const tokens = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const curr = rawTokens[idx];
    const prev = tokens[tokens.length - 1];

    if (prev) {
      const prevCanMultiply =
        prev.type === 'NUMBER' ||
        prev.type === 'VAR' ||
        prev.type === 'CONST' ||
        prev.type === 'RPAREN';

      const currCanMultiply =
        curr.type === 'VAR' ||
        curr.type === 'CONST' ||
        curr.type === 'FUNC' ||
        curr.type === 'LPAREN';

      if (prevCanMultiply && currCanMultiply) {
        tokens.push({ type: 'OP', value: '*' });
      }
    }
    tokens.push(curr);
  }

  return tokens;
}

function toRPN(tokens) {
  const output = [];
  const stack = [];
  let depth = 0;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const prev = tokens[i - 1];

    if (token.type === 'NUMBER' || token.type === 'VAR' || token.type === 'CONST') {
      output.push(token);
      continue;
    }

    if (token.type === 'FUNC') {
      stack.push(token);
      continue;
    }

    if (token.type === 'LPAREN') {
      depth++;
      if (depth > MAX_PAREN_DEPTH) {
        throw new Error(`Kurung bersarang maksimal ${MAX_PAREN_DEPTH} tingkat`);
      }
      stack.push(token);
      continue;
    }

    if (token.type === 'RPAREN') {
      depth--;
      if (depth < 0) throw new Error('Tanda kurung tutup berlebih');
      while (stack.length > 0 && stack[stack.length - 1].type !== 'LPAREN') {
        output.push(stack.pop());
      }
      if (stack.length === 0) throw new Error('Tanda kurung tidak berpasangan');
      stack.pop(); // Buang LPAREN
      if (stack.length > 0 && stack[stack.length - 1].type === 'FUNC') {
        output.push(stack.pop());
      }
      continue;
    }

    if (token.type === 'OP') {
      let opSym = token.value;
      const isUnaryPosition =
        i === 0 ||
        prev.type === 'OP' ||
        prev.type === 'LPAREN';

      if (isUnaryPosition && (opSym === '-' || opSym === '+')) {
        opSym = opSym === '-' ? 'u-' : 'u+';
      }

      const o1 = OPERATORS[opSym];
      if (!o1) throw new Error(`Operator tidak valid: ${opSym}`);

      // Operator unary prefix langsung masuk stack tanpa menggeser operator biner sebelumnya
      if (o1.args === 2) {
        while (stack.length > 0) {
          const top = stack[stack.length - 1];
          if (top.type === 'FUNC') {
            output.push(stack.pop());
            continue;
          }
          if (top.type === 'OP') {
            const o2 = OPERATORS[top.value];
            const shouldPop =
              (o1.assoc === 'L' && o1.prec <= o2.prec) ||
              (o1.assoc === 'R' && o1.prec < o2.prec);
            if (shouldPop) {
              output.push(stack.pop());
              continue;
            }
          }
          break;
        }
      }

      stack.push({ type: 'OP', value: opSym });
    }
  }

  if (depth !== 0) throw new Error('Tanda kurung belum ditutup');

  while (stack.length > 0) {
    const top = stack.pop();
    if (top.type === 'LPAREN' || top.type === 'RPAREN') {
      throw new Error('Tanda kurung tidak seimbang');
    }
    output.push(top);
  }

  return output;
}

export function compileExpression(expr) {
  const tokens = tokenize(expr);
  const rpn = toRPN(tokens);

  return function evaluate(x, scope = {}) {
    const evalStack = [];

    for (let i = 0; i < rpn.length; i++) {
      const tok = rpn[i];

      if (tok.type === 'NUMBER' || tok.type === 'CONST') {
        evalStack.push(tok.value);
      } else if (tok.type === 'VAR') {
        if (tok.value === 'x') {
          evalStack.push(x);
        } else if (Object.prototype.hasOwnProperty.call(scope, tok.value)) {
          evalStack.push(scope[tok.value]);
        } else {
          evalStack.push(1);
        }
      } else if (tok.type === 'OP') {
        const op = OPERATORS[tok.value];
        if (op.args === 1) {
          if (evalStack.length < 1) return NaN;
          const a = evalStack.pop();
          evalStack.push(op.fn(a));
        } else {
          if (evalStack.length < 2) return NaN;
          const b = evalStack.pop();
          const a = evalStack.pop();
          evalStack.push(op.fn(a, b));
        }
      } else if (tok.type === 'FUNC') {
        if (evalStack.length < 1) return NaN;
        const a = evalStack.pop();
        evalStack.push(FUNCTIONS[tok.value](a));
      }
    }

    return evalStack.length === 1 ? evalStack[0] : NaN;
  };
}

export function extractParameters(expr) {
  try {
    const tokens = tokenize(expr);
    const vars = new Set();
    for (const tok of tokens) {
      if (tok.type === 'VAR' && tok.value !== 'x') {
        vars.add(tok.value);
      }
    }
    return Array.from(vars);
  } catch {
    return [];
  }
}
