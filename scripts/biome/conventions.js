import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin"

const typesFile = /(?:^|[/\\])(?:types|[^/\\]+\.types)\.ts$/
const trivia = /(?:\s+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)*/y
const comments = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g

export const moduleLayout = defineRule({
  query: ast("JS_MODULE_ITEM_LIST"),
  run(list, context) {
    const source = list.text
    let offset = 0
    let previous
    let hasFunction = false
    for (const item of list.children()) {
      const group = declarationGroup(item)
      if (group === "import" && previous && previous !== "import") {
        registerDiagnostic(
          item,
          "error",
          "Place imports at the beginning of the module.",
        )
      }
      if (typesFile.test(context.filePath) && !isTypeOnlyItem(item, group)) {
        registerDiagnostic(
          item,
          "error",
          "Keep runtime code outside the types module.",
        )
      }
      // The pinned Biome exposes trimmed node text. Read only the trivia between siblings.
      trivia.lastIndex = offset
      const gap = trivia.exec(source)[0].replace(comments, "#")
      offset = trivia.lastIndex + item.text.length
      if (
        previous &&
        (group !== previous || group === "function" || group === "type") &&
        !/\n[ \t]*\r?\n/.test(gap)
      ) {
        registerDiagnostic(
          item,
          "error",
          "Leave a blank line between declaration groups and between functions or types.",
        )
      }
      if (group === "variable" && hasFunction) {
        registerDiagnostic(
          item,
          "error",
          "Place module constants and variables before function declarations.",
        )
      }
      if (group === "function") hasFunction = true
      previous = group
    }
  },
})

export const separateTypes = defineRule({
  query: ast(
    "TS_TYPE_ALIAS_DECLARATION",
    "TS_INTERFACE_DECLARATION",
    "TS_OBJECT_TYPE",
  ),
  run(node, context) {
    if (node.kind === "TS_OBJECT_TYPE") {
      let parent = node.parent
      while (parent && parent.kind !== "JS_FORMAL_PARAMETER") {
        if (
          parent.kind === "JS_FUNCTION_BODY" ||
          parent.kind === "TS_TYPE_ALIAS_DECLARATION"
        )
          return
        parent = parent.parent
      }
      if (!parent) return
    }
    if (
      !typesFile.test(context.filePath) &&
      !/\.d\.[cm]?ts$/.test(context.filePath)
    ) {
      registerDiagnostic(
        node,
        "error",
        "Move this declaration to the owning area's types.ts or *.types.ts.",
      )
    }
  },
})

export const namedTypeImports = defineRule({
  query: ast("JS_IMPORT_NAMESPACE_CLAUSE"),
  run(node) {
    if (node.typeToken)
      registerDiagnostic(node, "error", "Import the types you use by name.")
  },
})

// The native useExplicitReturnType rule permits functions passed as arguments.
export const callbackReturnType = defineRule({
  query: ast("JS_ARROW_FUNCTION_EXPRESSION", "JS_FUNCTION_EXPRESSION"),
  run(node, context) {
    if (
      /\.[cm]?tsx?$/.test(context.filePath) &&
      node.parent?.kind === "JS_CALL_ARGUMENT_LIST" &&
      !node.returnTypeAnnotation
    ) {
      registerDiagnostic(
        node,
        "error",
        "Declare the TypeScript callback return type.",
      )
    }
  },
})

function declarationGroup(item) {
  const declaration = item.exportClause ?? item
  switch (declaration.kind) {
    case "JS_IMPORT":
      return "import"
    case "JS_FUNCTION_DECLARATION":
      return "function"
    case "JS_VARIABLE_DECLARATION_CLAUSE":
    case "JS_VARIABLE_STATEMENT":
      for (const variable of declaration.declaration.declarators) {
        const kind = variable.initializer?.expression.kind
        if (
          kind !== "JS_ARROW_FUNCTION_EXPRESSION" &&
          kind !== "JS_FUNCTION_EXPRESSION"
        )
          return "variable"
      }
      return "function"
    case "TS_INTERFACE_DECLARATION":
    case "TS_TYPE_ALIAS_DECLARATION":
      return "type"
    default:
      return "statement"
  }
}

function isTypeOnlyItem(item, group) {
  if (group === "type") return true
  const clause = item.exportClause ?? item.importClause
  if (!clause) return false
  if (clause.typeToken) return true
  const specifiers = clause.namedSpecifiers?.specifiers ?? clause.specifiers
  return (
    Array.isArray(specifiers) &&
    specifiers.length > 0 &&
    specifiers.every((specifier) => Boolean(specifier.typeToken))
  )
}
