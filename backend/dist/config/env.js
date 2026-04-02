"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadEnvironment = loadEnvironment;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
let loaded = false;
function loadEnvironment(forceReload = false) {
    if (loaded && !forceReload) {
        return;
    }
    const candidates = [
        path_1.default.resolve(process.cwd(), ".env"),
        path_1.default.resolve(__dirname, "../../.env")
    ];
    for (const envPath of candidates) {
        dotenv_1.default.config({ path: envPath, override: false });
    }
    loaded = true;
}
