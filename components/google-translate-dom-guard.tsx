"use client";

import { useEffect } from "react";

const NOT_FOUND_ERR = "NotFoundError";

function isNotFoundError(error: unknown) {
  return (
    error instanceof DOMException &&
    (error.name === NOT_FOUND_ERR || error.code === DOMException.NOT_FOUND_ERR)
  );
}

export function GoogleTranslateDomGuard() {
  useEffect(() => {
    const nodePrototype = Node.prototype as Node & {
      __googleTranslateGuardInstalled?: boolean;
      __originalRemoveChild?: typeof Node.prototype.removeChild;
      __originalInsertBefore?: typeof Node.prototype.insertBefore;
    };

    if (nodePrototype.__googleTranslateGuardInstalled) {
      return;
    }

    const originalRemoveChild = Node.prototype.removeChild;
    const originalInsertBefore = Node.prototype.insertBefore;

    nodePrototype.__googleTranslateGuardInstalled = true;
    nodePrototype.__originalRemoveChild = originalRemoveChild;
    nodePrototype.__originalInsertBefore = originalInsertBefore;

    Node.prototype.removeChild = function removeChild<T extends Node>(child: T): T {
      try {
        return originalRemoveChild.call(this, child) as T;
      } catch (error) {
        if (isNotFoundError(error)) {
          if (child.parentNode) {
            return originalRemoveChild.call(child.parentNode, child) as T;
          }
          return child;
        }
        throw error;
      }
    };

    Node.prototype.insertBefore = function insertBefore<T extends Node>(
      child: T,
      referenceNode: Node | null
    ): T {
      try {
        return originalInsertBefore.call(this, child, referenceNode) as T;
      } catch (error) {
        if (isNotFoundError(error)) {
          return originalInsertBefore.call(this, child, null) as T;
        }
        throw error;
      }
    };
  }, []);

  return null;
}
