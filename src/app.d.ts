declare global {
	interface D1PreparedStatement {
		bind(...values: unknown[]): D1PreparedStatement;
		all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
		first<T = Record<string, unknown>>(): Promise<T | null>;
		run<T = unknown>(): Promise<T>;
	}

	interface D1Database {
		prepare(query: string): D1PreparedStatement;
	}

	interface Ai {
		run(model: string, input: unknown): Promise<{ response?: unknown }>;
	}

	namespace App {
		interface Platform {
			env: {
				DB: D1Database;
				AI?: Ai;
			};
		}
	}
}

export {};
