import { Logger } from "../../src/formProcessing/logger";
import {FormContextRegistry} from "../../src/utils/formContextRegistry";

describe("Logger", () => {
    let consoleInfoSpy: jest.SpyInstance;
    let consoleWarnSpy: jest.SpyInstance;
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(() => {
        consoleInfoSpy = jest.spyOn(console, "info").mockImplementation(() => {});
        consoleWarnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
        consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

        const localStorageMock = {
            getItem: jest.fn(() => "[]"),
            setItem: jest.fn(),
        };

        Object.defineProperty(window, "localStorage", {
            value: localStorageMock,
            writable: true,
            configurable: true,
        });

        Logger.configure({
            loggingEnabled: true,
            developerErrorCallback: jest.fn(),
            forwardWarningsAsErrors: false
        });
    });


    afterEach(() => {
        jest.clearAllMocks();
    });

    it("logs info messages with correct format", () => {
        Logger.logInfo("Info message", "LoggerTest");
        expect(consoleInfoSpy).toHaveBeenCalledWith("[INFO] [LoggerTest] Info message");
    });

    it("logs warning messages and stores them", () => {
        Logger.logWarning("Warning message", "LoggerTest");
        expect(consoleWarnSpy).toHaveBeenCalledWith("[WARNING] [LoggerTest] Warning message");
        expect(localStorage.setItem).toHaveBeenCalled();
    });

    it("calls developer callback on error", () => {
        const devCallback = jest.fn();
        Logger.configure({
            loggingEnabled: true,
            developerErrorCallback: devCallback
        });

        Logger.logError("Something went wrong", "LoggerTest");
        expect(devCallback).toHaveBeenCalled();
        expect(consoleErrorSpy).toHaveBeenCalledWith("[ERROR] [LoggerTest] Something went wrong");
    });

    it("triggers callback on warning if forwarding enabled", () => {
        const devCallback = jest.fn();
        Logger.configure({
            loggingEnabled: true,
            forwardWarningsAsErrors: true,
            developerErrorCallback: devCallback
        });

        Logger.logWarning("Forwarded warning", "LoggerTest");
        expect(devCallback).toHaveBeenCalledWith(expect.any(Error));
    });

    it("skips logging when disabled", () => {
        Logger.configure({ loggingEnabled: false });
        Logger.logInfo("This should not appear");
        expect(consoleInfoSpy).not.toHaveBeenCalled();
    });
    it("logs messages with correlation ID (formId context)", () => {
        const formId = "testForm";
        const fakeCorrelationId = "cid-1234";
        FormContextRegistry.set(formId, {
            formId,
            correlationId: fakeCorrelationId,
            formEl: document.createElement("form")
        });

        Logger.logInfo("Correlated info", "LoggerTest", formId);
        expect(consoleInfoSpy).toHaveBeenCalledWith(
            `[${formId}] [INFO] [LoggerTest] (CID: ${fakeCorrelationId}) Correlated info`
        );
        // checking that localStorage key includes formId
        expect(localStorage.setItem).toHaveBeenCalledWith(
            `logs-${formId}`,
            expect.stringContaining("Correlated info")
        );
    });
});