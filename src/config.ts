// src/config.ts
import { StateRepository } from "./types";

export interface LibraryConfig {
  loggingEnabled?: boolean;
  developerErrorCallback?: (error: Error) => void;
  stateRepository?: StateRepository;
}
export interface LoggerConfig {
  loggingEnabled?: boolean;
  developerErrorCallback?: (error: Error) => void;
}
