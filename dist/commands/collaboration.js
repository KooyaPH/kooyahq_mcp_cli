import { chatCommands } from './chat/specs.js';
import { postCommands } from './posts/specs.js';
export function collaborationCommands(enabled) {
    const commands = [...postCommands, ...chatCommands];
    if (!enabled)
        return commands;
    // The same schemas drive command parsing, help and MCP discovery. Never mutate the legacy ones.
    const current = structuredClone(commands);
    for (const command of current) {
        if (command.query) {
            delete command.query.category;
            delete command.query.sort;
            delete command.query.order;
            if (command.query.search)
                command.query.search.maxLength = 160;
        }
        if (command.name === 'chat conversations read') {
            command.body = { through: { apiName: 'through', format: 'object-id', description: 'Most recent message actually displayed.' } };
            command.requiredOptions = ['conversation-id', 'through'];
        }
        if (command.name === 'posts update')
            command.atLeastOne = [['content', 'image', 'attachment']];
        if (command.body) {
            for (const key of ['category', 'tags', 'draft', 'format'])
                delete command.body[key];
            if (command.body.content && command.name.startsWith('posts ')) {
                command.body.content = { apiName: 'content', maxLength: 20_000, description: 'Plain text with line breaks.' };
            }
            if (command.body['option-index'])
                command.body['option-index'].max = 4;
            const properties = command.body.poll?.jsonSchema?.properties;
            if (properties?.options)
                properties.options.maxItems = 5;
        }
        for (const attachment of command.multipartFiles ?? []) {
            attachment.maxBytes = Math.min(attachment.maxBytes, 24 * 1024 * 1024);
        }
    }
    current.push({
        name: 'chat conversations transfer-ownership',
        method: 'POST',
        path: '/chat/conversations/:conversationId/transfer-ownership',
        pathParams: { 'conversation-id': { apiName: 'conversationId', format: 'object-id' } },
        body: { 'user-id': { apiName: 'userId', format: 'object-id' } },
        requiredOptions: ['conversation-id', 'user-id'],
        confirmation: 'Transfer ownership of {conversation-id} to {user-id}?',
    });
    return current;
}
//# sourceMappingURL=collaboration.js.map