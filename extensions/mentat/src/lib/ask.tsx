import {
	Action,
	ActionPanel,
	Detail,
	Form,
	getPreferenceValues,
	Icon,
	Keyboard,
	useNavigation,
} from "@vicinae/api";
import { stream } from "@prdlk/vicinae-kit";
import { useEffect, useState } from "react";
import { extraPath, requireRunning } from "./mentat";

const ANSWER_TIMEOUT_MS = 180_000;

/** Streams `mentat query` into a Detail view. */
export function Answer({ question }: { question: string }) {
	const [text, setText] = useState("");
	const [error, setError] = useState<Error>();
	const [running, setRunning] = useState(true);
	const [attempt, setAttempt] = useState(0);

	// biome-ignore lint/correctness/useExhaustiveDependencies: attempt re-runs the question
	useEffect(() => {
		const { "show-in-sidebar": sidebar, "no-tools": noTools } =
			getPreferenceValues<Preferences>();
		const args = ["query"];
		if (sidebar) args.push("--ui");
		if (noTools) args.push("--no-tools");
		args.push("--", question);
		const controller = new AbortController();
		setText("");
		setError(undefined);
		setRunning(true);
		requireRunning()
			.then(() =>
				stream("mentat", args, {
					onData: (chunk) => setText((t) => t + chunk),
					signal: controller.signal,
					extraPath: extraPath(),
					timeoutMs: ANSWER_TIMEOUT_MS,
				}),
			)
			.catch((reason: unknown) => {
				if (controller.signal.aborted) return;
				setError(reason instanceof Error ? reason : new Error(String(reason)));
			})
			.finally(() => {
				if (!controller.signal.aborted) setRunning(false);
			});
		return () => controller.abort();
	}, [question, attempt]);

	const body = text.trim() || (running ? "_Thinking…_" : "");
	const failure = error ? `\n\n> **Mentat failed:** ${error.message}` : "";
	return (
		<Detail
			navigationTitle="Ask Mentat"
			isLoading={running}
			markdown={`**${question}**\n\n${body}${failure}`}
			actions={
				<ActionPanel>
					<Action.CopyToClipboard title="Copy Answer" content={text.trim()} />
					<Action.Push
						title="Ask Another Question"
						icon={Icon.QuestionMarkCircle}
						target={<AskForm />}
						shortcut={Keyboard.Shortcut.Common.New}
					/>
					<Action
						title="Ask Again"
						icon={Icon.RotateAntiClockwise}
						shortcut={Keyboard.Shortcut.Common.Refresh}
						onAction={() => setAttempt((n) => n + 1)}
					/>
				</ActionPanel>
			}
		/>
	);
}

/** Asks for a question, then shows its answer. */
export function AskForm() {
	const { push } = useNavigation();
	const [error, setError] = useState<string>();
	return (
		<Form
			navigationTitle="Ask Mentat"
			actions={
				<ActionPanel>
					<Action.SubmitForm
						title="Ask"
						icon={Icon.QuestionMarkCircle}
						onSubmit={(values: Form.Values) => {
							const question = String(values.question ?? "").trim();
							if (!question) return setError("Enter a question");
							push(<Answer question={question} />);
						}}
					/>
				</ActionPanel>
			}
		>
			<Form.TextArea
				id="question"
				title="Question"
				placeholder="What did we decide about the release date?"
				error={error}
				onChange={() => setError(undefined)}
				autoFocus
			/>
		</Form>
	);
}
