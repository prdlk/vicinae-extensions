import { setTimeout as sleep } from "node:timers/promises";
import { runInTerminal } from "@vicinae/api";
import { run } from "@prdlk/vicinae-kit";
import { installer, probe } from "./mentat";

const READY_WAIT_MS = 20_000;

/**
 * Starts mentat.service, or opens a terminal running the source checkout's
 * installer when Mentat is not installed (as the Omarchy bar widget does).
 * Resolves to a message for the user.
 */
export async function startMentat(): Promise<string> {
	const p = await probe();
	if (p.kind === "running") return "Mentat is already running";
	if (p.kind === "missing") {
		const script = installer();
		if (!script) {
			throw new Error(
				"Mentat is not installed. Set Mentat Source Checkout in the extension preferences to build and install it.",
			);
		}
		await runInTerminal(["bash", script, "--enable"], {
			hold: true,
			title: "Install Mentat",
		});
		return "Installing Mentat in a terminal";
	}
	// --no-block: the unit is Type=notify and its first start downloads models.
	await run("systemctl", ["--user", "start", "--no-block", "mentat.service"]);
	const deadline = Date.now() + READY_WAIT_MS;
	while (Date.now() < deadline) {
		await sleep(1_000);
		if ((await probe()).kind === "running") return "Mentat started";
	}
	return "Mentat is starting (see systemctl --user status mentat.service)";
}
