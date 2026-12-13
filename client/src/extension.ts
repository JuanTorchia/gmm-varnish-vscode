import * as path from 'path';
import { commands, DiagnosticSeverity, env, ExtensionContext, Uri, window, workspace } from 'vscode';
import { LanguageClient, LanguageClientOptions, ServerOptions, TransportKind } from 'vscode-languageclient/node';
import { REPOSITORY_URL } from './ratingPrompt';
import { createRatingPrompt } from './ratingPromptController';

let client: LanguageClient | undefined;

export function activate(context: ExtensionContext): void {
  const serverModule = context.asAbsolutePath(path.join('server', 'out', 'server.js'));
  const serverOptions: ServerOptions = {
    run: { module: serverModule, transport: TransportKind.ipc },
    debug: { module: serverModule, transport: TransportKind.ipc, options: { execArgv: ['--nolazy', '--inspect=6011'] } },
  };
  const onSuccessfulValidation = createRatingPrompt(context);
  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ scheme: 'file', language: 'vcl' }],
    synchronize: { fileEvents: workspace.createFileSystemWatcher('**/*.vcl') },
    outputChannelName: 'VCL Config',
    middleware: {
      handleDiagnostics: (uri, diagnostics, next) => {
        next(uri, diagnostics);
        if (!diagnostics.some((diagnostic) => diagnostic.severity === DiagnosticSeverity.Error)) onSuccessfulValidation();
      },
    },
  };
  client = new LanguageClient('vcl', 'VCL Language Server', serverOptions, clientOptions);
  void client.start().catch((error: unknown) => window.showErrorMessage(`VCL language server failed to start: ${String(error)}`));
  context.subscriptions.push(commands.registerCommand('vcl.restartServer', async () => {
    if (!client) return;
    await client.stop();
    await client.start();
    void window.showInformationMessage('VCL language server restarted.');
  }));
  context.subscriptions.push(commands.registerCommand('vcl.openGitHub', openGitHub));
}

const GITHUB_LINKS = [
  { label: '$(star) Star on GitHub', detail: 'A star helps other developers find VCL Config.', url: REPOSITORY_URL },
  { label: '$(issues) Report an Issue', detail: 'Report a bug or a false diagnostic.', url: `${REPOSITORY_URL}/issues/new/choose` },
  { label: '$(comment-discussion) Discussions', detail: 'Ask a question or suggest a feature.', url: `${REPOSITORY_URL}/discussions` },
];

async function openGitHub(): Promise<void> {
  const picked = await window.showQuickPick(GITHUB_LINKS, { placeHolder: 'VCL Config on GitHub' });
  if (picked) await env.openExternal(Uri.parse(picked.url));
}

export function deactivate(): PromiseLike<void> | undefined {
  return client?.stop();
}
