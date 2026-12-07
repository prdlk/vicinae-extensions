import { showHUD } from "@vicinae/api";
import { showFailure } from "@prdlk/vicinae-kit";
import { mentat, modeOf, requireRunning } from "./lib/mentat";

export default async function Command() {
	try {
		await requireRunning();
		const on = modeOf(await mentat(["mode", "meeting", "toggle"]), "meeting");
		await showHUD(on ? "Mentat meeting mode on" : "Mentat meeting mode off");
	} catch (error) {
		await showFailure("Could not switch meeting mode", error);
	}
}
