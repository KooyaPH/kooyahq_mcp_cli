import { ValidationError } from '../../core/errors.js';

type RecordValue = Record<string, unknown>;

export function normalizeBoardColumnCompletion(commandName: string, body: RecordValue): void {
  if ((commandName === 'boards create' || commandName === 'boards update') && Array.isArray(body.columns)) {
    body.columns = body.columns.map((column) => {
      if (!isRecord(column)) return column;
      return { ...column, isDoneColumn: completionValue(column.name) };
    });
    return;
  }

  if (commandName === 'boards columns add') {
    body.isDone = completionValue(body.name);
    return;
  }

  if (commandName !== 'boards columns update') return;
  if (body.name !== undefined) {
    body.isDone = completionValue(body.name);
    return;
  }
  if (body.isDone !== undefined) {
    throw new ValidationError(
      'Include --name when changing column completion; only an exact name of Done can be complete.',
    );
  }
}

function completionValue(name: unknown): boolean {
  return name === 'Done';
}

function isRecord(value: unknown): value is RecordValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
