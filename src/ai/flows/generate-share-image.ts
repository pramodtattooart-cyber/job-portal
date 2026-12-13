
'use server';
/**
 * @fileOverview An AI flow to generate a shareable image card for a business.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';

const GenerateShareImageInputSchema = z.object({
  businessName: z.string().describe("The name of the business."),
  tagline: z.string().optional().describe("A catchy tagline for the business."),
  logoDataUri: z.string().url().describe("A data URI of the business logo. Format: 'data:<mimetype>;base64,<encoded_data>'."),
  shopUrl: z.string().url().describe("The URL to the vendor's shop page, for the QR code."),
  address: z.string().optional().describe("The physical address of the business."),
  phone: z.string().optional().describe("The contact phone number."),
  instagramHandle: z.string().optional().describe("The business's Instagram handle, e.g., @username."),
  youtubeHandle: z.string().optional().describe("The business's YouTube channel handle or a website URL."),
});
export type GenerateShareImageInput = z.infer<typeof GenerateShareImageInputSchema>;

const GenerateShareImageOutputSchema = z.object({
  imageDataUri: z.string().url().describe("The generated image as a data URI."),
});
export type GenerateShareImageOutput = z.infer<typeof GenerateShareImageOutputSchema>;

const generateShareImageFlow = ai.defineFlow(
  {
    name: 'generateShareImageFlow',
    inputSchema: GenerateShareImageInputSchema,
    outputSchema: GenerateShareImageOutputSchema,
  },
  async (input) => {
    // Improved prompt for higher reliability and including the URL as text.
    const promptParts = [
      `You are a talented graphic designer. Your task is to create a professional and visually appealing digital business card as a vertical image.`,
      `Analyze the provided business logo. Based on the logo's colors, choose a suitable theme (either light or dark) that creates a modern, clean, and high-contrast design. Ensure all text is easily readable.`,
      `The card MUST include the business logo provided in the image input.`,
      `The card MUST include a prominent QR Code that encodes this exact URL: ${input.shopUrl}`,
      `Below the QR code, clearly display the shop's URL as text: ${input.shopUrl.replace(/^(https?:\/\/)/, '')}`, // Removes http/https for cleaner look
      `\nBusiness Details to include:`,
      `- Business Name: ${input.businessName}`,
    ];

    if (input.tagline) promptParts.push(`- Tagline: "${input.tagline}"`);
    if (input.phone) promptParts.push(`- Phone: ${input.phone}`);
    if (input.address) promptParts.push(`- Address: ${input.address}`);
    if (input.instagramHandle) promptParts.push(`- Instagram: ${input.instagramHandle}`);
    if (input.youtubeHandle) promptParts.push(`- YouTube: ${input.youtubeHandle}`);
    
    const promptText = promptParts.join('\n');

    const { media } = await ai.generate({
        model: 'googleai/gemini-2.0-flash-preview-image-generation',
        prompt: [
            { media: { url: input.logoDataUri } },
            { text: promptText },
        ],
        config: {
          responseModalities: ['TEXT', 'IMAGE'],
        },
      });

    if (!media?.url) {
      throw new Error('Image generation failed. The model did not return an image.');
    }
    
    return { imageDataUri: media.url };
  }
);

export async function generateShareImage(input: GenerateShareImageInput): Promise<GenerateShareImageOutput> {
  return generateShareImageFlow(input);
}
