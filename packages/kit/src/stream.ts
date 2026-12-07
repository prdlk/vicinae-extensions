import { spawn } from "node:child_process";
import { CommandError, type RunOptions, searchPath } from "./run";

export interface StreamOptions extends Omit<RunOptions, "maxBuffer"> {
	/** Called with each stdout chunk as it arrives. */
	onData: (chunk: string) => void;
	/** Aborting kills the program; the promise then rejects with an AbortError. */
	signal?: AbortSignal;
}

/**
 * Run a program with an argv array (never a shell string), passing stdout to
 * `onData` as it arrives. Resolves to the whole stdout; rejects with a
 * CommandError like `run` (stderr as the message on a non-zero exit).
 */
export function stream(
	command: string,
	args: string[],
	options: StreamOptions,
): Promise<string> {
	const path = searchPath(options.extraPath);
	const { promise, resolve, reject } = Promise.withResolvers<string>();
	const child = spawn(command, args, {
		cwd: options.cwd,
		env: { ...process.env, ...options.env, PATH: path },
		signal: options.signal,
		timeout: options.timeoutMs ?? 120_000,
		stdio: ["pipe", "pipe", "pipe"],
	});
	let out = "";
	let err = "";
	child.stdout.setEncoding("utf8");
	child.stderr.setEncoding("utf8");
	child.stdout.on("data", (chunk: string) => {
		out += chunk;
		options.onData(chunk);
	});
	child.stderr.on("data", (chunk: string) => {
		err += chunk;
	});
	child.on("error", (error: NodeJS.ErrnoException) => {
		if (error.name === "AbortError") return reject(error);
		const message =
			error.code === "ENOENT"
				? `${command} not found on the PATH Vicinae uses: ${path}`
				: error.message;
		reject(new CommandError(message, command, error.code ?? null, err));
	});
	child.on("close", (code, signal) => {
		if (code === 0) return resolve(out);
		if (options.signal?.aborted) return;
		const message = signal
			? `${command} timed out or was interrupted (${signal})`
			: err.trim() || `${command} exited with code ${code}`;
		reject(new CommandError(message, command, code, err));
	});
	child.stdin.on("error", () => undefined);
	child.stdin.end(options.input);
	return promise;
}
