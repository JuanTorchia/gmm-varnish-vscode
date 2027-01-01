import { CodeAction, CodeActionContext, CodeActionKind, CodeActionTriggerKind, Diagnostic } from 'vscode-languageserver/node';
import { Target, targetNames } from './model';
import { diagnosticSource, RuleId, ruleIds } from './validation';

export const reportFalsePositiveCommand = 'vcl.reportFalsePositive';

const newIssueUrl = 'https://github.com/JuanTorchia/gmm-varnish-vscode/issues/new';

/** One action per rule. The command carries only the rule ID, because messages can quote the file. */
export function falsePositiveReports({ diagnostics, only, triggerKind }: CodeActionContext): CodeAction[] {
  // `editor.codeActionsOnSave` requests a kind automatically and runs every result, which would open the browser on save.
  if (only && (triggerKind === CodeActionTriggerKind.Automatic || !only.includes(CodeActionKind.QuickFix))) return [];
  const byRule = new Map<RuleId, Diagnostic[]>();
  for (const diagnostic of diagnostics) {
    const { source, code } = diagnostic;
    if (source === diagnosticSource && isRuleId(code)) byRule.set(code, [...(byRule.get(code) ?? []), diagnostic]);
  }
  return Array.from(byRule, ([rule, reported]) => {
    const title = `Report false positive (${rule})`;
    return { title, kind: CodeActionKind.QuickFix, diagnostics: reported, command: { title, command: reportFalsePositiveCommand, arguments: [rule] } };
  });
}

/** The prefilled issue form, or undefined if `rule` is not a rule of this linter. */
export function falsePositiveIssueUrl(rule: unknown, extensionVersion: string, target: Target): string | undefined {
  if (!isRuleId(rule)) return undefined;
  // The keys are the field IDs of .github/ISSUE_TEMPLATE/false_positive.yml.
  const query = new URLSearchParams({ template: 'false_positive.yml', rule, 'extension-version': extensionVersion });
  // settings.json accepts any text as the target.
  if (Object.hasOwn(targetNames, target)) query.set('target', targetNames[target]);
  return `${newIssueUrl}?${query.toString()}`;
}

function isRuleId(value: unknown): value is RuleId {
  return (ruleIds as readonly unknown[]).includes(value);
}
