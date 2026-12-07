import {
	Action,
	ActionPanel,
	Color,
	Icon,
	List,
	openExtensionPreferences,
	showToast,
	Toast,
} from "@vicinae/api";
import { showFailure, useAsync } from "@prdlk/vicinae-kit";
import { type ReactNode, useEffect } from "react";
import { AskForm } from "./lib/ask";
import {
	installer,
	mentat,
	type Probe,
	paused,
	probe,
	type Status,
	stateText,
} from "./lib/mentat";
import { startMentat } from "./lib/start";

const POLL_MS = 3_000;

const onOff = (on: boolean) => ({
	tag: {
		value: on ? "On" : "Off",
		color: on ? Color.Green : Color.SecondaryText,
	},
});

export default function Command() {
	const { data, isLoading, revalidate } = useAsync<Probe>(probe, []);
	useEffect(() => {
		const timer = setInterval(revalidate, POLL_MS);
		return () => clearInterval(timer);
	}, [revalidate]);

	async function act(args: string[], failure: string) {
		try {
			await mentat(args);
		} catch (error) {
			await showFailure(failure, error);
		}
		revalidate();
	}

	async function start() {
		const toast = await showToast({
			style: Toast.Style.Animated,
			title: "Starting Mentat…",
		});
		try {
			const message = await startMentat();
			toast.style = Toast.Style.Success;
			toast.title = message;
		} catch (error) {
			toast.style = Toast.Style.Failure;
			toast.title = "Could not start Mentat";
			toast.message = error instanceof Error ? error.message : String(error);
		}
		revalidate();
	}

	if (!data) return <List isLoading={isLoading} />;
	if (data.kind !== "running") {
		return <NotRunning probe={data} onStart={start} onRetry={revalidate} />;
	}
	const s = data.status;
	return (
		<List searchBarPlaceholder="Mentat">
			<List.Section title="Mentat" subtitle={stateText(s)}>
				<List.Item
					title="Listening"
					subtitle={
						paused(s) ? "Microphone and system audio paused" : undefined
					}
					icon={paused(s) ? Icon.MicrophoneDisabled : Icon.Microphone}
					keywords={["pause", "resume", "mute"]}
					accessories={[onOff(!paused(s))]}
					actions={
						<Actions
							primary={
								<Action
									title={paused(s) ? "Resume Listening" : "Pause Listening"}
									icon={paused(s) ? Icon.Play : Icon.Pause}
									onAction={() =>
										act(
											[paused(s) ? "resume" : "pause"],
											"Could not switch listening",
										)
									}
								/>
							}
							onRefresh={revalidate}
						/>
					}
				/>
				<List.Item
					title="Meeting Mode"
					subtitle="System audio feeds the Q&A sidebar"
					icon={Icon.TwoPeople}
					accessories={[onOff(s.modes.meeting)]}
					actions={
						<Actions
							primary={
								<Action
									title={
										s.modes.meeting ? "Stop Meeting Mode" : "Start Meeting Mode"
									}
									icon={s.modes.meeting ? Icon.Stop : Icon.Play}
									onAction={() =>
										act(
											["mode", "meeting", s.modes.meeting ? "off" : "on"],
											"Could not switch meeting mode",
										)
									}
								/>
							}
							onRefresh={revalidate}
						/>
					}
				/>
				<List.Item
					title="History Recording"
					subtitle="Screenshot notes of the focused window"
					icon={Icon.Monitor}
					keywords={["screen", "history"]}
					accessories={[onOff(s.modes.history)]}
					actions={
						<Actions
							primary={
								<Action
									title={
										s.modes.history
											? "Stop History Recording"
											: "Start History Recording"
									}
									icon={s.modes.history ? Icon.Stop : Icon.Play}
									onAction={() =>
										act(
											["mode", "history", s.modes.history ? "off" : "on"],
											"Could not switch history recording",
										)
									}
								/>
							}
							onRefresh={revalidate}
						/>
					}
				/>
			</List.Section>
			<List.Section title="Assistant">
				<TriggerItem status={s} onAct={act} onRefresh={revalidate} />
				<List.Item
					title="Ask Mentat…"
					subtitle="Type a question; the answer streams in"
					icon={Icon.QuestionMarkCircle}
					keywords={["query", "question"]}
					actions={
						<Actions
							primary={
								<Action.Push
									title="Ask Mentat"
									icon={Icon.QuestionMarkCircle}
									target={<AskForm />}
								/>
							}
							onRefresh={revalidate}
						/>
					}
				/>
				<List.Item
					title="Dismiss Sidebar"
					subtitle={s.ui_connected ? undefined : "Sidebar not connected"}
					icon={Icon.AppWindowSidebarRight}
					keywords={["hide", "close"]}
					actions={
						<Actions
							primary={
								<Action
									title="Dismiss Sidebar"
									icon={Icon.EyeDisabled}
									onAction={() =>
										act(["dismiss"], "Could not dismiss the sidebar")
									}
								/>
							}
							onRefresh={revalidate}
						/>
					}
				/>
			</List.Section>
			<StatusSection status={s} onRefresh={revalidate} />
		</List>
	);
}

function Actions({
	primary,
	onRefresh,
}: {
	primary: ReactNode;
	onRefresh: () => void;
}) {
	return (
		<ActionPanel>
			{primary}
			<Action
				title="Refresh"
				icon={Icon.RotateAntiClockwise}
				shortcut={{ modifiers: ["ctrl"], key: "r" }}
				onAction={onRefresh}
			/>
		</ActionPanel>
	);
}

function TriggerItem({
	status: s,
	onAct,
	onRefresh,
}: {
	status: Status;
	onAct: (args: string[], failure: string) => Promise<void>;
	onRefresh: () => void;
}) {
	const busy = s.trigger_state !== "" && s.trigger_state !== "idle";
	return (
		<List.Item
			title={busy ? "Cancel Assistant Request" : "Trigger Assistant"}
			subtitle={
				busy
					? `Assistant is ${s.trigger_state}`
					: "Listen for a request without the wake word"
			}
			icon={Icon.Waveform}
			keywords={["wake", "talk", "listen"]}
			accessories={
				busy ? [{ tag: { value: s.trigger_state, color: Color.Blue } }] : []
			}
			actions={
				<Actions
					primary={
						<Action
							title={busy ? "Cancel Request" : "Trigger Assistant"}
							icon={busy ? Icon.Stop : Icon.Microphone}
							onAction={() =>
								onAct(["toggle"], "Could not trigger the assistant")
							}
						/>
					}
					onRefresh={onRefresh}
				/>
			}
		/>
	);
}

function StatusSection({
	status: s,
	onRefresh,
}: {
	status: Status;
	onRefresh: () => void;
}) {
	const refresh = (
		<ActionPanel>
			<Action
				title="Refresh"
				icon={Icon.RotateAntiClockwise}
				onAction={onRefresh}
			/>
		</ActionPanel>
	);
	const h = s.history;
	const hermes = s.hermes;
	const notReady = s.workers.filter((w) => !w.ready);
	return (
		<List.Section title="Status">
			<List.Item
				title="Memories"
				icon={Icon.MemoryStick}
				accessories={[{ text: `${s.audio?.rows_total ?? 0} rows` }]}
				actions={refresh}
			/>
			<List.Item
				title="Screen Captures"
				icon={Icon.Camera}
				accessories={[
					{ text: `${h?.captures ?? 0} captured` },
					...(h?.private ? [{ text: `${h.private} private skipped` }] : []),
				]}
				actions={refresh}
			/>
			<List.Item
				title="Workers"
				icon={Icon.HardDrive}
				subtitle={notReady
					.map((w) => w.last_error || `${w.name} not ready`)
					.join("; ")}
				accessories={s.workers.map((w) => ({
					tag: { value: w.name, color: w.ready ? Color.Green : Color.Red },
				}))}
				actions={refresh}
			/>
			{hermes?.enabled ? (
				<List.Item
					title="Hermes Capture"
					icon={Icon.Cloud}
					subtitle={hermes.last_error || undefined}
					accessories={[
						{
							text: `${hermes.batches} batches · ${hermes.digests ?? 0} summaries`,
						},
						...(hermes.next_digest_ms
							? [
									{
										text: `next summary ${new Date(hermes.next_digest_ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
									},
								]
							: []),
						{
							tag: hermes.last_error
								? { value: "Error", color: Color.Red }
								: { value: "OK", color: Color.Green },
						},
					]}
					actions={refresh}
				/>
			) : null}
		</List.Section>
	);
}

function NotRunning({
	probe: p,
	onStart,
	onRetry,
}: {
	probe: Exclude<Probe, { kind: "running" }>;
	onStart: () => void;
	onRetry: () => void;
}) {
	const canInstall = p.kind === "missing" && installer() !== undefined;
	if (p.kind === "missing" && !canInstall) {
		return (
			<List>
				<List.EmptyView
					title="Mentat is not installed"
					description="Set Mentat Source Checkout in the extension preferences to build and install it, or add the directory holding the mentat CLI to Additional PATH."
					icon={Icon.Warning}
					actions={
						<ActionPanel>
							<Action
								title="Open Preferences"
								icon={Icon.Cog}
								onAction={openExtensionPreferences}
							/>
							<Action
								title="Retry"
								icon={Icon.RotateAntiClockwise}
								onAction={onRetry}
							/>
						</ActionPanel>
					}
				/>
			</List>
		);
	}
	return (
		<List>
			<List.Section
				title="Mentat"
				subtitle={canInstall ? "Not installed" : "Not running"}
			>
				<List.Item
					title={canInstall ? "Install Mentat" : "Start Mentat"}
					subtitle={canInstall ? "Builds from source in a terminal" : p.message}
					icon={canInstall ? Icon.Download : Icon.Power}
					actions={
						<ActionPanel>
							<Action
								title={canInstall ? "Install Mentat" : "Start Mentat"}
								icon={canInstall ? Icon.Download : Icon.Power}
								onAction={onStart}
							/>
							<Action
								title="Retry"
								icon={Icon.RotateAntiClockwise}
								onAction={onRetry}
							/>
							<Action
								title="Open Preferences"
								icon={Icon.Cog}
								onAction={openExtensionPreferences}
							/>
						</ActionPanel>
					}
				/>
			</List.Section>
		</List>
	);
}
