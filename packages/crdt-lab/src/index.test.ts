import { describe, expect, it } from "vitest";
import { SequenceReplica, type SequenceOperation } from "./index.js";
import * as Y from "yjs";
import * as encoding from "lib0/encoding";
import * as decoding from "lib0/decoding";
import * as syncProtocol from "y-protocols/sync";

function synchronize(
  replicas: readonly SequenceReplica[],
  operations: readonly SequenceOperation[],
) {
  for (const replica of replicas) {
    replica.applyOperations(operations);
  }
}

function replicaPair(initialText: string): [SequenceReplica, SequenceReplica] {
  const source = new SequenceReplica("initial", initialText);
  const alice = new SequenceReplica("alice");
  const bob = new SequenceReplica("bob");
  alice.applyOperations(source.history());
  bob.applyOperations(source.history());
  return [alice, bob];
}

describe("educational Sequence CRDT", () => {
  it("converges after concurrent insertions at the same position", () => {
    const [alice, bob] = replicaPair("Hello");

    const aliceOperations = alice.insertCharacter(1, "A");
    const bobOperations = bob.insertCharacter(1, "B");

    synchronize([alice], bobOperations);
    synchronize([bob], aliceOperations);

    expect(alice.text()).toBe(bob.text());
    expect(alice.text()).toBe("HABello");
  });

  it("converges after concurrent deletions", () => {
    const [alice, bob] = replicaPair("Hello");

    const aliceOperations = alice.delete(1);
    const bobOperations = bob.delete(1);

    synchronize([alice], bobOperations);
    synchronize([bob], aliceOperations);

    expect(alice.text()).toBe("Hllo");
    expect(bob.text()).toBe("Hllo");
  });

  it("is idempotent when the same operation is applied repeatedly", () => {
    const source = new SequenceReplica("source", "Hi");
    const replica = new SequenceReplica("replica");
    const operations = source.history();

    expect(replica.applyOperations(operations)).toBe(2);
    expect(replica.applyOperations(operations)).toBe(0);
    expect(replica.text()).toBe("Hi");
  });

  it("handles delayed and out-of-order delivery", () => {
    const source = new SequenceReplica("source", "");
    const a = source.insertCharacter(0, "A");
    const b = source.insertCharacter(1, "B");
    const c = source.insertCharacter(2, "C");
    const replica = new SequenceReplica("replica");

    replica.applyOperations([...c, ...a, ...b]);
    expect(replica.text()).toBe("ABC");
  });

  it("preserves descendants when an origin character is deleted", () => {
    const source = new SequenceReplica("source", "AB");
    const replica = new SequenceReplica("replica");
    replica.applyOperations(source.history());

    const insertion = source.insertCharacter(1, "X");
    const deletion = source.delete(0);

    replica.applyOperations([insertion[0]!, deletion[0]!]);
    expect(replica.text()).toBe("XB");
  });

  it("converges repeatedly across arbitrary operation batches", () => {
    const [alice, bob] = replicaPair("Hello");

    const aliceOperations = [...alice.insert(1, "A"), ...alice.delete(4, 1)];
    const bobOperations = [...bob.insert(5, "!"), ...bob.delete(0, 1)];

    synchronize([alice], bobOperations);
    synchronize([bob], aliceOperations);

    alice.applyOperations(alice.history());
    bob.applyOperations(bob.history());

    expect(alice.text()).toBe(bob.text());
  });
});

describe("Yjs synchronization protocol", () => {
  it("converges two Y.XmlFragment replicas", () => {
    const left = new Y.Doc();
    const right = new Y.Doc();
    const leftText = left.getText("content");
    const rightText = right.getText("content");

    leftText.insert(0, "Hello");

    const initialUpdate = Y.encodeStateAsUpdate(left);
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, syncProtocol.messageYjsUpdate);
    syncProtocol.writeUpdate(encoder, initialUpdate);
    const payload = encoding.toUint8Array(encoder);
    const decoder = decoding.createDecoder(payload);
    decoding.readVarUint(decoder);
    syncProtocol.readUpdate(decoder, right, "test");

    rightText.insert(5, "!");
    leftText.insert(5, "?");

    const leftUpdate = Y.encodeStateAsUpdate(left);
    const rightUpdate = Y.encodeStateAsUpdate(right);
    Y.applyUpdate(left, rightUpdate);
    Y.applyUpdate(right, leftUpdate);

    expect(leftText.toString()).toBe(rightText.toString());
  });
});
