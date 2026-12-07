import { existsSync } from "node:fs";
import { join } from "node:path";
import { getPreferenceValues } from "@vicinae/api";
import { CommandError, run } from "@prdlk/vicinae-kit";

/** The subset of `mentat status --json` this extension shows. */
export interface Status {
	state: string; // listening | paused | …
	uptime_ms: number;
	trigger_state: string; // idle | listening | thinking | speaking | error
	ui_connected: boolean;
	modes: { meeting: boolean; history: boolean; trigger: boolean };
	workers: {
		name: string;
		running: boolean;
		ready: boolean;
		last_error: string;
	}[];
	audio?: { rows_total?: number };
	history?: { captures: number; skipped: number; private?: number };
	hermes?: {
		enabled: boolean;
		batches: number;
		digests?: number;
		next_digest_ms?: number;
		last_error: string;
	};
}

/**
 * What `mentat status` found: the daemon's status, a CLI that cannot reach a
 * daemon ("stopped"), or no CLI at all ("missing").
 */
export type Probe =
	| { kind: "running"; status: Status }
	| { kind: "stopped"; message: string }
	| { kind: "missing"; message: string };

export function extraPath(): string[] {
	// Vicinae passes unset optional preferences as null, so a destructuring default never applies.
	const extra = getPreferenceValues<Preferences>()["extra-path"] ?? "";
	return extra.split(":").filter(Boolean);
}

/** Runs `mentat <args>` and resolves to its stdout. */
export function mentat(args: string[], timeoutMs = 15_000): Promise<string> {
	return run("mentat", args, { extraPath: extraPath(), timeoutMs });
}

export async function probe(): Promise<Probe> {
	try {
		const status = JSON.parse(await mentat(["status", "--json"], 5_000));
		if (status === null || typeof status !== "object" || !status.modes) {
			return { kind: "stopped", message: "mentat status returned no status" };
		}
		return { kind: "running", status };
	} catch (error) {
		if (error instanceof CommandError && error.code === "ENOENT") {
			return { kind: "missing", message: error.message };
		}
		return {
			kind: "stopped",
			message: error instanceof Error ? error.message : String(error),
		};
	}
}

/** Like probe(), but throws a readable error unless the daemon is running. */
export async function requireRunning(): Promise<Status> {
	const p = await probe();
	if (p.kind === "running") return p.status;
	throw new Error(
		p.kind === "missing"
			? "Mentat is not installed. Run Start Mentat to install it."
			: "Mentat is not running. Run Start Mentat.",
	);
}

/** packaging/install.sh of the source checkout preference, when it exists. */
export function installer(): string | undefined {
	const { checkout } = getPreferenceValues<Preferences>();
	if (!checkout) return undefined;
	const path = join(checkout, "packaging", "install.sh");
	return existsSync(path) ? path : undefined;
}

export const paused = (s: Status) => s.state === "paused";

/** One-line state, as the Omarchy bar widget shows it. */
export function stateText(s: Status): string {
	if (paused(s)) return "Paused";
	if (s.modes.meeting) return "Meeting";
	if (s.trigger_state && s.trigger_state !== "idle") {
		return `Assistant ${s.trigger_state}`;
	}
	return s.modes.trigger ? 'Listening for "mentat"' : "Idle";
}

/** `mentat mode` prints "meeting on · history off · trigger armed". */
export function modeOf(output: string, mode: "meeting" | "history"): boolean {
	return new RegExp(`\\b${mode} on\\b`).test(output);
}
