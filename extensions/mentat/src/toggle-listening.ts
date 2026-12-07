import { showHUD } from "@vicinae/api";
import { showFailure } from "@prdlk/vicinae-kit";
import { mentat, paused, requireRunning } from "./lib/mentat";

export default async function Command() {
	try {
		const resume = paused(await requireRunning());
		await mentat([resume ? "resume" : "pause"]);
		await showHUD(resume ? "Mentat is listening" : "Mentat paused");
	} catch (error) {
		await showFailure("Could not switch listening", error);
	}
}
