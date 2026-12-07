import type { LaunchProps } from "@vicinae/api";
import { Answer, AskForm } from "./lib/ask";

export default function Command(
	props: LaunchProps<{ arguments: Arguments.AskMentat }>,
) {
	const question = props.arguments.question?.trim();
	return question ? <Answer question={question} /> : <AskForm />;
}
