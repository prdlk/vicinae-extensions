import { showHUD } from "@vicinae/api";
import { showFailure } from "@prdlk/vicinae-kit";
import { mentat, requireRunning } from "./lib/mentat";

export default async function Command() {
	try {
		await requireRunning();
		// Prints the new state: "listening" (a request is awaited) or "idle" (cancelled).
		const state = (await mentat(["toggle"])).trim();
		await showHUD(
			state === "listening"
				? "Mentat is listening…"
				: "Mentat request cancelled",
		);
	} catch (error) {
		await showFailure("Could not trigger the assistant", error);
	}
}
