const C = {
  reset:  '\x1b[0m',
  dim:    '\x1b[2m',
  bold:   '\x1b[1m',
  blue:   '\x1b[34m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  cyan:   '\x1b[36m',
} as const;

type LogContext = Record<string, unknown>;

export interface ILogger {
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, error?: unknown, context?: LogContext): void;
}

class Logger implements ILogger {
  constructor(private readonly namespace: string) {}

  private ts(): string {
    return new Date().toISOString();
  }

  private line(levelLabel: string, color: string, message: string, context?: LogContext): string {
    const ts  = `${C.dim}${this.ts()}${C.reset}`;
    const lvl = `${color}${C.bold}[${levelLabel}]${C.reset}`;
    const ns  = `${C.cyan}[${this.namespace}]${C.reset}`;
    const ctx = context ? ` ${C.dim}${JSON.stringify(context)}${C.reset}` : '';
    return `${ts} ${lvl} ${ns} ${message}${ctx}`;
  }

  info(message: string, context?: LogContext): void {
    console.log(this.line('INFO ', C.blue, message, context));
  }

  warn(message: string, context?: LogContext): void {
    console.warn(this.line('WARN ', C.yellow, message, context));
  }

  error(message: string, error?: unknown, context?: LogContext): void {
    console.error(this.line('ERROR', C.red, message, context));
    if (error instanceof Error) {
      console.error(`${C.dim}${error.stack ?? error.message}${C.reset}`);
    } else if (error !== undefined) {
      console.error(`${C.dim}${String(error)}${C.reset}`);
    }
  }
}

export function createLogger(namespace: string): ILogger {
  return new Logger(namespace);
}
