// ajaxHandler.ts

export async function sendValidationRequest(endpoint: string, fieldId: string, value: any): Promise<any> {
    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fieldId, value }),
        });

        if (!response.ok) throw new Error(`Server responded with ${response.status}`);

        return await response.json();
    } catch (error) {
        console.error(`AJAX error: ${error}`);
        return { valid: false, errorMessage: "Server validation failed" };
    }
}
