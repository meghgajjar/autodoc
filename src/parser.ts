import {
  Node,
  Project,
  type ArrowFunction,
  type FunctionDeclaration,
  type FunctionExpression,
  type MethodDeclaration,
  type SourceFile,
} from "ts-morph";

type Callable = FunctionDeclaration | FunctionExpression | ArrowFunction | MethodDeclaration;

function getComments(node: Node): string[] {
  return node.getLeadingCommentRanges().map((comment) => comment.getText());
}

function describeCallable(
  fn: Callable,
  name: string,
  kind: "function" | "method",
  commentOwner: Node = fn,
) {
  const parameters = fn.getParameters().map((param) => ({
    name: param.getName(),
    declaration: param.getText(),
    defaultValue: param.getInitializer()?.getText() ?? null,
    type: param.getTypeNode()?.getText() ?? param.getType().getText(param),
  }));
  const typeParams = fn.getTypeParameters().map((param) => param.getText());
  const generics = typeParams.length > 0 ? `<${typeParams.join(", ")}>` : "";
  const returnType = fn.getReturnTypeNode()?.getText() ?? fn.getReturnType().getText(fn);
  const args = parameters.map((param) => param.declaration).join(", ");

  return {
    kind,
    name,
    signature: `${name}${generics}(${args}): ${returnType}`,
    parameters,
    returnType,
    body: fn.getBody()?.getText() ?? null,
    source: fn.getText(),
    comments: getComments(commentOwner),
    line: fn.getStartLineNumber(),
  };
}

function describeClass(cls: ReturnType<SourceFile["getClasses"]>[number]) {
  const name = cls.getName() ?? "default";

  return {
    kind: "class" as const,
    name,
    signature: `class ${name}`,
    parameters: [],
    returnType: null,
    body: cls.getText(),
    source: cls.getText(),
    comments: getComments(cls),
    line: cls.getStartLineNumber(),
  };
}

function getSymbols(file: SourceFile) {
  const symbols: Array<ReturnType<typeof describeCallable> | ReturnType<typeof describeClass>> = [];

  for (const statement of file.getStatements()) {
    if (Node.isFunctionDeclaration(statement)) {
      symbols.push(describeCallable(statement, statement.getName() ?? "default", "function"));
    } else if (Node.isVariableStatement(statement)) {
      for (const variable of statement.getDeclarations()) {
        const fn = variable.getInitializer();
        if (Node.isArrowFunction(fn) || Node.isFunctionExpression(fn)) {
          symbols.push(describeCallable(fn, variable.getName(), "function", statement));
        }
      }
    } else if (Node.isClassDeclaration(statement)) {
      const cls = describeClass(statement);
      symbols.push(cls);

      for (const method of statement.getMethods()) {
        symbols.push(describeCallable(method, `${cls.name}.${method.getName()}`, "method"));
      }
    }
  }

  return symbols;
}

export function parseFiles(paths: string[]) {
  const project = new Project({
    compilerOptions: { allowJs: true, strict: true },
  });

  const files = paths.map((path) => project.addSourceFileAtPath(path));

  return files.map((file) => ({
    path: file.getFilePath(),
    symbols: getSymbols(file),
  }));
}
