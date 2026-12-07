import { showHUD } from "@vicinae/api";
import { showFailure } from "@prdlk/vicinae-kit";
import { startMentat } from "./lib/start";

export default async function Command() {
	try {
		await showHUD(await startMentat());
	} catch (error) {
		await showFailure("Could not start Mentat", error);
	}
}
