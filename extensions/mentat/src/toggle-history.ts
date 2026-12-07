import { showHUD } from "@vicinae/api";
import { showFailure } from "@prdlk/vicinae-kit";
import { mentat, modeOf, requireRunning } from "./lib/mentat";

export default async function Command() {
	try {
		await requireRunning();
		const on = modeOf(await mentat(["mode", "history", "toggle"]), "history");
		await showHUD(
			on ? "Mentat history recording on" : "Mentat history recording off",
		);
	} catch (error) {
		await showFailure("Could not switch history recording", error);
	}
}
