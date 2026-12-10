import { afterEach, expect, it, vi } from "vitest";
import { render, screen } from "@/test-utils";
import StudioAdminPage from "./page";

const status = { enabled: false, api_url: "http://studio:4317", public_url: "https://studio.example.com", client_id: "school-platform", origin: "https://lumate.example.com", return_url: "https://lumate.example.com/studio-return", client_secret_configured: false, webhook_secret_configured: false };

afterEach(() => vi.unstubAllGlobals());

it("allows an administrator to enter pairing secrets and saves without echoing them", async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => status }).mockResolvedValueOnce({ ok: true, json: async () => ({ ...status, enabled: true, client_secret_configured: true, webhook_secret_configured: true }) });
  vi.stubGlobal("fetch", fetchMock);
  const { user } = render(<StudioAdminPage />);
  await screen.findByDisplayValue("school-platform");
  await user.type(screen.getByPlaceholderText("至少 16 个字符"), "client-secret-long-enough");
  await user.type(screen.getByPlaceholderText("至少 32 个字符"), "w".repeat(32));
  await user.click(screen.getByRole("checkbox", { name: "启用 Studio 集成" }));
  await user.click(screen.getByRole("button", { name: "保存配对信息" }));
  expect(fetchMock).toHaveBeenCalledWith("/api/integrations/studio/admin/config", expect.objectContaining({ method: "PUT", credentials: "include" }));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).client_id).toBe("school-platform");
  await screen.findByText(/配对信息已保存/);
  expect(screen.getByPlaceholderText("至少 16 个字符")).toHaveValue("");
  expect(screen.queryByText("client-secret-long-enough")).toBeNull();
});
