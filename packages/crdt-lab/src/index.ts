export const ROOT_ID = "ROOT";

export interface InsertOperation {
  type: "insert";
  operationId: string;
  replicaId: string;
  lamport: number;
  characterId: string;
  value: string;
  originId: string;
}

export interface DeleteOperation {
  type: "delete";
  operationId: string;
  replicaId: string;
  lamport: number;
  targetId: string;
}

export type SequenceOperation = InsertOperation | DeleteOperation;

interface CharacterNode {
  id: string;
  value: string;
  originId: string;
  replicaId: string;
  lamport: number;
}

function compareNodes(left: CharacterNode, right: CharacterNode): number {
  if (left.lamport !== right.lamport) {
    return right.lamport - left.lamport;
  }
  if (left.replicaId !== right.replicaId) {
    return left.replicaId.localeCompare(right.replicaId);
  }
  return left.id.localeCompare(right.id);
}

export class SequenceReplica {
  readonly replicaId: string;
  private lamport = 0;
  private readonly nodes = new Map<string, CharacterNode>();
  private readonly tombstones = new Set<string>();
  private readonly appliedOperations = new Map<string, SequenceOperation>();

  constructor(replicaId: string, initialText = "") {
    if (!replicaId.trim()) {
      throw new Error("Replica id is required.");
    }
    this.replicaId = replicaId;
    if (initialText) {
      this.insertText(0, initialText);
    }
  }

  insert(index: number, value: string): InsertOperation[] {
    if (value.length === 0) return [];
    return [...value].flatMap((character) =>
      this.insertCharacter(index++, character),
    );
  }

  private insertText(index: number, value: string): InsertOperation[] {
    return this.insert(index, value);
  }

  insertCharacter(index: number, value: string): InsertOperation[] {
    const visible = this.visibleNodes();
    if (!Number.isInteger(index) || index < 0 || index > visible.length) {
      throw new RangeError("Insert index is outside the current text.");
    }

    this.lamport += 1;
    const originId =
      index === 0 ? ROOT_ID : (visible[index - 1]?.id ?? ROOT_ID);
    const characterId = `${this.replicaId}:${this.lamport}`;
    const operation: InsertOperation = {
      type: "insert",
      operationId: `insert:${characterId}`,
      replicaId: this.replicaId,
      lamport: this.lamport,
      characterId,
      value,
      originId,
    };
    this.applyOperation(operation);
    return [operation];
  }

  delete(index: number, count = 1): DeleteOperation[] {
    if (!Number.isInteger(index) || index < 0) {
      throw new RangeError("Delete index is outside the current text.");
    }
    if (!Number.isInteger(count) || count < 0) {
      throw new RangeError("Delete count must be a non-negative integer.");
    }

    const visible = this.visibleNodes();
    if (index + count > visible.length) {
      throw new RangeError("Delete range is outside the current text.");
    }

    return visible.slice(index, index + count).map((node) => {
      this.lamport += 1;
      const operation: DeleteOperation = {
        type: "delete",
        operationId: `delete:${this.replicaId}:${this.lamport}`,
        replicaId: this.replicaId,
        lamport: this.lamport,
        targetId: node.id,
      };
      this.applyOperation(operation);
      return operation;
    });
  }

  applyOperation(operation: SequenceOperation): boolean {
    if (this.appliedOperations.has(operation.operationId)) {
      return false;
    }

    this.lamport = Math.max(this.lamport, operation.lamport);
    this.appliedOperations.set(operation.operationId, operation);

    if (operation.type === "delete") {
      this.tombstones.add(operation.targetId);
      return true;
    }

    if (!this.nodes.has(operation.characterId)) {
      this.nodes.set(operation.characterId, {
        id: operation.characterId,
        value: operation.value,
        originId: operation.originId,
        replicaId: operation.replicaId,
        lamport: operation.lamport,
      });
    }
    return true;
  }

  applyOperations(operations: readonly SequenceOperation[]): number {
    let applied = 0;
    for (const operation of operations) {
      if (this.applyOperation(operation)) applied += 1;
    }
    return applied;
  }

  text(): string {
    return this.visibleNodes()
      .map((node) => node.value)
      .join("");
  }

  history(): SequenceOperation[] {
    return [...this.appliedOperations.values()];
  }

  hasApplied(operationId: string): boolean {
    return this.appliedOperations.has(operationId);
  }

  private visibleNodes(): CharacterNode[] {
    const result: CharacterNode[] = [];

    const visit = (originId: string) => {
      const children = [...this.nodes.values()]
        .filter((node) => node.originId === originId)
        .sort(compareNodes);

      for (const child of children) {
        if (!this.tombstones.has(child.id)) {
          result.push(child);
        }
        visit(child.id);
      }
    };

    visit(ROOT_ID);
    return result;
  }
}
