const assert = require("node:assert/strict");
const path = require("node:path");
const { createJiti } = require("jiti");

async function main() {
	const jiti = createJiti(__filename);
	const extension = await jiti.import(path.join(__dirname, "../extensions/chinese-reasoning-summary.ts"));

	assert.equal(extension.needsChineseTranslation("**Checking provider configuration**"), true);
	assert.equal(extension.needsChineseTranslation("**检查 provider 配置**"), false);
	assert.deepEqual(
		extension.collectThinkingRuns([
			{ type: "thinking", thinking: "First" },
			{ type: "thinking", thinking: "Second" },
			{ type: "text", text: "Answer" },
			{ type: "thinking", thinking: "Third" },
		]),
		["First\n\nSecond", "Third"],
	);
	assert.deepEqual(
		extension.parseTranslations('```json\n{"translations":["译文"]}\n```', 1),
		["译文"],
	);

	const handlers = new Map();
	let transformer;
	const pi = {
		on(name, handler) {
			handlers.set(name, handler);
		},
		registerMarkdownTransformer(handler) {
			transformer = handler;
		},
	};
	extension.default(pi);

	let request;
	const notifications = [];
	const statuses = [];
	const ctx = {
		modelRegistry: {
			find(provider, model) {
				assert.equal(provider, "openai-codex");
				assert.equal(model, "gpt-5.6-luna");
				return { provider, id: model, api: "openai-codex-responses" };
			},
			hasConfiguredAuth() {
				return true;
			},
			async complete(model, context, options) {
				request = { model, context, options };
				return {
					role: "assistant",
					content: [{ type: "text", text: '{"translations":["**检查 provider 配置**"]}' }],
					stopReason: "stop",
				};
			},
		},
		ui: {
			setHiddenThinkingLabel() {},
			setStatus(key, text) {
				statuses.push([key, text]);
			},
			notify(message, type) {
				notifications.push([message, type]);
			},
		},
		signal: undefined,
	};

	const source = "**Checking provider configuration**";
	const message = {
		role: "assistant",
		content: [{ type: "thinking", thinking: source, thinkingSignature: "opaque" }],
		api: "openai-codex-responses",
		provider: "openai-codex",
		model: "gpt-5.6-sol",
	};

	await handlers.get("message_start")({ message }, ctx);
	assert.equal(
		transformer(source, { messageType: "assistant-thinking", isStreaming: true, availableWidth: 80 }),
		"**正在生成中文行动摘要…**",
	);
	await handlers.get("message_end")({ message }, ctx);
	assert.equal(
		transformer(source, { messageType: "assistant-thinking", isStreaming: false, availableWidth: 80 }),
		"**检查 provider 配置**",
	);

	assert.equal(message.content[0].thinking, source, "display translation must not mutate signed thinking");
	assert.equal(message.content[0].thinkingSignature, "opaque");
	assert.equal(request.model.id, "gpt-5.6-luna");
	assert.equal(request.options.reasoningEffort, "minimal");
	assert.equal(request.options.reasoningSummary, "concise");
	assert.equal(request.options.serviceTier, "priority");
	assert.equal(request.options.textVerbosity, "low");
	assert.equal(request.options.cacheRetention, "none");
	assert.deepEqual(notifications, []);
	assert.deepEqual(statuses, [
		["chinese-reasoning-summary", "Luna 正在汉化行动摘要…"],
		["chinese-reasoning-summary", undefined],
	]);

	console.log("chinese-reasoning-summary: unit checks passed");
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
