import * as path from 'path';
import { commands, ExtensionContext, window, workspace } from 'vscode';
import { LanguageClient, LanguageClientOptions, ServerOptions, TransportKind } from 'vscode-languageclient/node';

let client: LanguageClient | undefined;

export function activate(context: ExtensionContext): void {
  const serverModule = context.asAbsolutePath(path.join('server', 'out', 'server.js'));
  const serverOptions: ServerOptions = {
    run: { module: serverModule, transport: TransportKind.ipc },
    debug: { module: serverModule, transport: TransportKind.ipc, options: { execArgv: ['--nolazy', '--inspect=6011'] } },
  };
  const clientOptions: LanguageClientOptions = {
    documentSelector: [{ scheme: 'file', language: 'vcl' }],
    synchronize: { fileEvents: workspace.createFileSystemWatcher('**/*.vcl') },
    outputChannelName: 'VCL Config',
  };
  client = new LanguageClient('vcl', 'VCL Language Server', serverOptions, clientOptions);
  void client.start().catch((error: unknown) => window.showErrorMessage(`VCL language server failed to start: ${String(error)}`));
  context.subscriptions.push(commands.registerCommand('vcl.restartServer', async () => {
    if (!client) return;
    await client.stop();
    await client.start();
    void window.showInformationMessage('VCL language server restarted.');
  }));
}

export function deactivate(): PromiseLike<void> | undefined {
  return client?.stop();
}
