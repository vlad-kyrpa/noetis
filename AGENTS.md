# Development Rules

These rules keep the codebase predictable, testable, and easy to move across platforms.

## Workflow

1. Plan
2. Tests
3. Implement so tests are green
4. Review and back to step 1 until the requirements are met 

Important: Ask the user if they want the next step

## Types

- Use strict TypeScript.
- Do not use `any`.
- Do not guess types when creating constants.
- Define explicit return types for functions and class methods.
- Prefer inferred types for local implementation details when the assignment makes the type obvious.
- Do not annotate callback parameters or return values inside `map`, `filter`, `find`, `flatMap`, or similar collection methods unless inference fails or a type predicate is required.
- Keep shared module types in a `types.ts` file at the module root.
- Prefer narrow domain types over loose primitives when the value has meaning.
- Use enums instead of string literal union types for a fixed set of domain values (e.g. `AppArea.Notes`, not `'notes'`). Use string-valued members when the value is shown, stored, or sent over the wire.
- Key records over an enum with computed keys (`[AppArea.Notes]: …`) so every member must be handled.
- No concrete class/function should depend on other concrete class object -> use interfaces.

## Function Style

- ONLY and ABSOLUTELY pure functions no exceptions.
- Pass dependencies and required objects as parameters.
- Avoid hidden module state.
- Avoid `let` and `var`; ONLY `const`.
- Use functional collection methods such as `map`, `flatMap`, `filter`, and `forEach` instead of manual loops when they stay readable.
- Avoid mutation unless the mutation is isolated inside the application core or a storage adapter.

## Naming

- Use descriptive names that say what a thing does or holds; avoid bare generic words like `attempt`, `request`, `send`, `data`, `result`, `params`, `token`, `value`, `handle`.
- Name functions verb-first after their effect: `attemptRequest`, `createOutgoingHeaders`, `resolveEndpointPath`, not `attempt`, `withAuthorization`, `toPath`.
- Name predicates and boolean constants as questions: `isUnauthorizedFailure`, `hasValidationIssues`, `wasRotatedMeanwhile`.
- Qualify values that have siblings or a lifecycle: `initialAccessToken` / `latestAccessToken`, `callerHeaders` / `outgoingHeaders`, `refreshResult`.
- Name lookup records after the mapping they perform: `REFRESH_FAILURE_TO_API_FAILURE`, not `REFRESH_FAILURES`.
- Do not promise more than the value guarantees: headers that only _may_ carry a token are `outgoingHeaders`, not `authorizedHeaders`.
- Keep established domain terms short when they are already precise (`decode`, `id`, `modulePath`).

## Parameters

- If a function has more than one parameter, create a named parameters interface.

## Control Flow

- Prefer maps/records over long `if` or `switch` chains when selecting behavior by key.
- Keep nesting shallow.
- If logic goes deeper than one or two levels, extract a helper or split the flow.
- Long if() conditions are descructured and extracted
- Do not over-extract linear code that is already easy to read.

## Constants

- Extract constants instead of using magic numbers or repeated strings.
- Name constants after domain meaning, not just value shape.
- Keep constants close to the module that owns them unless they are shared domain concepts.

## Architecture Boundaries

- Keep the core pure and storage-agnostic.
- Keep React code out of the core and application layer.
- In React components, compute decisions and derived rendering values in named `const` declarations before the `return` block. Like `backTo === null ? null` should be named by const, but the return component branching should be just there or extracted into a helper component.
- Keep filesystem paths and binary index details inside the storage layer.
- Route state changes through commands.
- Route reads through queries.
- Route change notifications through callbacks.

## Modules

- Use ES modules.
- Write relative imports without `.ts` or `.js` extensions.
- Example: `import { createNote } from "./create-note"`.

## Classes and State

- Keep OOP limited.
- The core may be a class if it is the central stateful abstraction.
- Initialize stateful objects at the project root.
- Prefer functions and plain data for most module logic.

## Errors

- Return typed failures for expected domain errors.
- Use Result pattern.
- Throw only for unexpected or unrecoverable failures.
- Validation errors should be explicit enough for the UI to show useful feedback.

## Comments

- EVERY named function, method, class, and functional unit should have a short intent comment. Inline callbacks and lookup entries have none.
- Comments should explain why the code exists, not restate what the code already says.
- Include parameter details only when they clarify non-obvious behavior.
- Apart from function documentation, do not write comments: a comment is either unnecessary or points to an architectural flaw. Remove it, or fix the design (rename, extract a function, introduce a type) until the code needs no explanation.

## Styling

- Use a black theme by default.
- Define shared design values as CSS variables in the main global CSS file imported by the app entrypoint.
- Keep fonts, color palette, border radiuses, spacing, margins, layout sizes, shadows, transitions, and opacity values in global CSS variables.
- Component styles should consume global CSS variables instead of hard-coded design values.
