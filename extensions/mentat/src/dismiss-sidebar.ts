import { showHUD } from "@vicinae/api";
import { showFailure } from "@prdlk/vicinae-kit";
import { mentat, requireRunning } from "./lib/mentat";

export default async function Command() {
	try {
		await requireRunning();
		await mentat(["dismiss"]);
		await showHUD("Mentat sidebar hidden");
	} catch (error) {
		await showFailure("Could not dismiss the sidebar", error);
	}
}
