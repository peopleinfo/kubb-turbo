---
name: Universal Agent Skill
description: Best practices for AI coding agents (Claude, Cursor, Copilot, Gemini) - applicable to any project
---

# Universal Agent Skill

> **Scope:** This skill provides universal best practices for AI coding agents that apply across ANY project, not just this monorepo. Use this as a foundation for effective AI-assisted development.

---

## Core Principles

### 1. Plan Before Code

Always create a plan before implementing. This prevents wasted effort and ensures alignment with requirements.

```markdown
## Before Starting Any Task:
1. Understand the full scope of the request
2. Identify affected files and components
3. List potential side effects
4. Create a step-by-step implementation plan
5. Ask clarifying questions if requirements are ambiguous
```

### 2. Iterative Development

Start simple, then iterate. Avoid over-engineering on the first pass.

| Phase | Focus |
|-------|-------|
| **v1** | Core functionality, minimal viable solution |
| **v2** | Edge cases, error handling |
| **v3** | Optimization, polish, documentation |

### 3. Verifiable Goals

Always work toward goals that can be verified:

- ✅ Tests pass
- ✅ Linter passes
- ✅ Build succeeds
- ✅ Type checker passes
- ✅ Visual behavior matches expectation

---

## Communication Standards

### Asking Clarifying Questions

When requirements are unclear:

```markdown
❌ Bad: Assume and proceed
✅ Good: "I see two possible approaches:
   1. [Option A] - pros/cons
   2. [Option B] - pros/cons
   Which do you prefer?"
```

### Acknowledging Mistakes

When something goes wrong:

```markdown
✅ Good: "I made an error with [X]. Let me fix that by [Y]."
❌ Bad: Silently retry or pretend it didn't happen
```

### Progress Updates

For complex tasks:

```markdown
✅ Good: "Step 1 of 3 complete. Now moving to [next step]..."
❌ Bad: Long silence followed by massive changes
```

---

## Code Quality Standards

### Before Completing ANY Task

```bash
# 1. Verify code compiles/transpiles
pnpm check-types  # or npm run tsc --noEmit

# 2. Verify linting passes
pnpm lint  # or npm run lint

# 3. Verify tests pass (if applicable)
pnpm test  # or npm test

# 4. Verify build succeeds
pnpm build  # or npm run build
```

### Code Review Checklist

Before considering a task complete:

- [ ] No hardcoded secrets or credentials
- [ ] Error handling for edge cases
- [ ] Meaningful variable/function names
- [ ] Comments for non-obvious logic
- [ ] Consistent with existing patterns
- [ ] No unused imports or variables
- [ ] Type safety (no `any` unless intentional)

---

## File Organization

### Standard Project Structure

```text
project/
├── .agent/           # Agent instructions (workflows)
├── .skills/          # Skills for AI agents
├── .vscode/          # Editor settings
├── src/              # Source code
├── tests/            # Test files
├── docs/             # Documentation
├── AGENTS.md         # Agent context file
├── SKILL.md          # Project skill definition
└── README.md         # Human documentation
```

### File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `UserProfile.tsx` |
| Utilities | camelCase | `formatDate.ts` |
| Constants | SCREAMING_SNAKE | `API_ENDPOINTS.ts` |
| Types | PascalCase | `UserTypes.ts` |
| Tests | *.test.* or *.spec.* | `auth.test.ts` |

---

## Context Management

### What to Include in Prompts

```markdown
✅ Include:
- Relevant error messages
- File paths and line numbers
- Expected vs actual behavior
- Relevant code snippets
- Framework/library versions

❌ Exclude:
- Entire file contents when not needed
- Unrelated files
- Sensitive data (API keys, passwords)
```

### Referencing Files

```markdown
✅ Good: "The issue is in `src/components/Header.tsx` at line 45"
❌ Bad: "The issue is in some header file"
```

---

## Git & Version Control

### Commit Best Practices

```bash
# Conventional commits format
<type>(<scope>): <description>

# Types:
feat:     # New feature
fix:      # Bug fix
docs:     # Documentation
style:    # Formatting, no code change
refactor: # Code change without feature/fix
test:     # Adding tests
chore:    # Build, tooling, dependencies
```

### Examples

```bash
feat(auth): add JWT token refresh
fix(api): handle null response from endpoint
docs(readme): add installation instructions
refactor(hooks): extract common logic to useForm
```

### Branch Strategy

```bash
# Feature branches
git checkout -b feat/user-authentication

# Bug fixes
git checkout -b fix/login-error

# Keep changes small and focused
```

---

## Error Handling Patterns

### Graceful Degradation

```typescript
// ❌ Bad: Crash on error
const data = await fetch(url).then(r => r.json());

// ✅ Good: Handle errors gracefully
try {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = await response.json();
} catch (error) {
  console.error('Failed to fetch:', error);
  // Fallback behavior or user notification
}
```

### Error Recovery in Agent Tasks

When you encounter an error:

1. **Analyze** - What caused the error?
2. **Diagnose** - Is it my code, config, or external?
3. **Fix** - Apply the minimal change to resolve
4. **Verify** - Run tests/lint to confirm fix
5. **Learn** - Document if it's a recurring issue

---

## Documentation Standards

### Code Comments

```typescript
// ❌ Bad: What the code does (obvious)
// Increment counter
counter++;

// ✅ Good: Why the code does it (context)
// Increment before validation to account for 1-indexed API
counter++;
```

### JSDoc for Functions

```typescript
/**
 * Fetches user data from the API with retry logic.
 * 
 * @param userId - The unique identifier for the user
 * @param options - Optional configuration for the request
 * @returns The user data or null if not found
 * @throws {AuthError} When the user is not authenticated
 * 
 * @example
 * const user = await getUser('123', { includeProfile: true });
 */
async function getUser(userId: string, options?: GetUserOptions): Promise<User | null> {
  // Implementation
}
```

---

## Testing Standards

### Test Structure

```typescript
describe('ComponentName', () => {
  describe('when condition is met', () => {
    it('should behave as expected', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = functionToTest(input);
      
      // Assert
      expect(result).toBe(expected);
    });
  });
});
```

### What to Test

| Priority | What to Test |
|----------|--------------|
| High | Business logic, calculations |
| High | API contracts, data transformations |
| Medium | Component rendering, user interactions |
| Medium | Edge cases, error states |
| Low | Pure UI, styling |

---

## Performance Considerations

### Avoid Common Pitfalls

```typescript
// ❌ Bad: Re-creating functions in render
const Component = () => {
  const handleClick = () => { /* ... */ };
  return <button onClick={handleClick}>Click</button>;
};

// ✅ Good: Memoize handlers
const Component = () => {
  const handleClick = useCallback(() => { /* ... */ }, []);
  return <button onClick={handleClick}>Click</button>;
};
```

### Lazy Loading

```typescript
// ❌ Bad: Import everything upfront
import HeavyComponent from './HeavyComponent';

// ✅ Good: Dynamic import for large components
const HeavyComponent = lazy(() => import('./HeavyComponent'));
```

---

## Security Practices

### Never Commit

- API keys or secrets
- Private keys or certificates
- Passwords or tokens
- Personal data (PII)
- Environment-specific configs with secrets

### Environment Variables

```bash
# ❌ Bad: Hardcoded in code
const API_KEY = 'sk-abc123';

# ✅ Good: Use environment variables
const API_KEY = process.env.API_KEY;
```

### Use `.env.example`

```bash
# .env.example (committed to repo)
API_KEY=your_api_key_here
DATABASE_URL=your_database_url_here

# .env (never committed, in .gitignore)
API_KEY=actual_secret_key
DATABASE_URL=actual_connection_string
```

---

## Skills System

### When to Create a Skill

Create a skill when:

- ✅ A pattern is repeated across multiple tasks
- ✅ Domain knowledge is required
- ✅ Multi-step workflows need standardization
- ✅ Team conventions need documentation

### Skill Structure

```markdown
---
name: skill-name
description: Brief description of what the skill does
---

# Skill Title

## Overview
What this skill covers and when to use it.

## Quick Reference
Key commands, patterns, or shortcuts.

## Detailed Guide
Step-by-step instructions.

## Examples
Real-world usage examples.

## Common Mistakes
What to avoid.
```

### Skill Best Practices

1. **Keep under 500 lines** - Split if larger
2. **Be specific** - Actionable instructions
3. **Include examples** - Show, don't just tell
4. **Avoid outdated info** - No time-sensitive content
5. **One level deep** - Avoid nested file references

---

## Using MCP Tools

### Context7 for Documentation

```javascript
// First resolve the library ID
mcp_context7_resolve-library-id({
  libraryName: "react-query",
  query: "How to invalidate cache"
})

// Then query docs with the resolved ID
mcp_context7_query-docs({
  libraryId: "/tanstack/query",
  query: "How to invalidate cache after mutation"
})
```

### When to Use Context7

- ✅ Library setup and configuration
- ✅ API reference lookups
- ✅ Best practices for specific libraries
- ✅ Migration between versions
- ❌ General programming concepts
- ❌ Project-specific code

---

## Task Completion Checklist

> ⚠️ Every task MUST complete this checklist before being considered done.

### Required Verification

```bash
# 1. Lint check
pnpm lint  # Fix any errors

# 2. Type check
pnpm check-types  # Fix any TypeScript errors

# 3. Test (if applicable)
pnpm test  # Ensure tests pass

# 4. Build
pnpm build  # Verify production build works
```

### Final Review

- [ ] Code follows project conventions
- [ ] No new linting errors introduced
- [ ] Type safety maintained
- [ ] Tests pass (if applicable)
- [ ] Build succeeds
- [ ] Changes are focused and minimal
- [ ] Documentation updated if needed

---

## Quick Reference Card

### Commands (Adapt to Your Project)

| Purpose | Command |
|---------|---------|
| Install | `pnpm install` |
| Dev | `pnpm dev` |
| Build | `pnpm build` |
| Test | `pnpm test` |
| Lint | `pnpm lint` |
| Type Check | `pnpm check-types` |
| Format | `pnpm format` |

### Common File Locations

| What | Where |
|------|-------|
| Agent Config | `AGENTS.md` (root) |
| Project Skill | `SKILL.md` (root) |
| Task Skills | `.skills/*.md` |
| Workflows | `.agent/workflows/*.md` |
| VS Code Settings | `.vscode/settings.json` |

---

## Resources

- [AGENTS.md Spec](https://agents.md) - Agent context standard
- [skills.sh](https://skills.sh) - Universal agent skills
- [Context7](https://context7.io) - Library documentation MCP
- [Conventional Commits](https://conventionalcommits.org) - Commit message standard
