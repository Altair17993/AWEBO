import { GoogleGenAI, Type } from "@google/genai";
import { ImageFile, IdentifiedProduct, Accessory, SearchType } from "../types";

const AMAZON_AFFILIATE_ID = "racoonaist00-20";

const identificationSchema = {
  type: Type.OBJECT,
  properties: {
    productName: {
      type: Type.STRING,
      description: "The full name and model of the identified product (e.g., 'Kärcher WD 4 Wet & Dry Vacuum Cleaner')."
    },
    category: {
      type: Type.STRING,
      description: "A general category for the product (e.g., 'Home Appliance', 'Electronics', 'Power Tool')."
    }
  },
  required: ["productName", "category"]
};

const accessoriesSchema = {
  type: Type.ARRAY,
  description: "A list of 5 relevant accessories, attachments, or parts.",
  items: {
    type: Type.OBJECT,
    properties: {
      name: {
        type: Type.STRING,
        description: "The name of the accessory or part (e.g., 'Crevice Tool', 'Upholstery Brush')."
      },
      searchTerm: {
        type: Type.STRING,
        description: "A concise search term for this specific accessory for use on Amazon (e.g., 'Kärcher WD4 crevice tool')."
      }
    },
    required: ["name", "searchTerm"]
  }
};

const replenishablesSchema = {
  type: Type.ARRAY,
  description: "A list of 5 relevant replenishable or consumable supplies for the product.",
  items: {
    type: Type.OBJECT,
    properties: {
      name: {
        type: Type.STRING,
        description: "The name of the consumable part (e.g., 'Fleece Filter Bags', 'Cartridge Filter')."
      },
      searchTerm: {
        type: Type.STRING,
        description: "A concise search term for this specific supply for use on Amazon (e.g., 'Kärcher WD4 fleece filter bags')."
      }
    },
    required: ["name", "searchTerm"]
  }
};

const callGemini = async (prompt: string, image: ImageFile | null, schema: object) => {
   if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const textPart = { text: prompt };
  const parts: ( {text: string} | { inlineData: { data: string, mimeType: string }})[] = [textPart];

  if (image) {
    parts.push({
      inlineData: {
        data: image.base64,
        mimeType: image.mimeType,
      },
    });
  }
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText);

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to process request with Gemini API: ${error.message}`);
    }
    throw new Error("An unknown error occurred while processing the request.");
  }
}

export const identifyProduct = async (image: ImageFile): Promise<IdentifiedProduct> => {
  const prompt = `Identify the main product in this image. Provide its specific brand and model name if possible. Also provide a general category for it.`;
  return callGemini(prompt, image, identificationSchema);
};

export const findAccessories = async (productName: string): Promise<Accessory[]> => {
    const prompt = `Find 5 common accessories or attachments for the following product: ${productName}.`;
    return callGemini(prompt, null, accessoriesSchema);
}

export const findReplenishables = async (productName: string): Promise<Accessory[]> => {
    const prompt = `Find 5 common replenishable supplies or consumable parts for the following product: ${productName}. For a vacuum, this would be filter bags or filters. For a printer, this would be ink cartridges.`;
    return callGemini(prompt, null, replenishablesSchema);
}

export const findSpecificItem = async (productName: string, searchTerm: string, type: SearchType): Promise<Accessory[]> => {
    const itemType = type === 'Accessories' ? 'accessory' : 'replenishable supply';
    const prompt = `Find 5 specific versions of the ${itemType} named "${searchTerm}" that are compatible with the product "${productName}". Provide specific search terms for Amazon.`;
    // We can reuse the accessories schema as the response format is identical
    return callGemini(prompt, null, accessoriesSchema);
};


export const createAmazonLink = (searchTerm: string): string => {
    const encodedSearchTerm = encodeURIComponent(searchTerm);
    return `https://www.amazon.com/s?k=${encodedSearchTerm}&tag=${AMAZON_AFFILIATE_ID}`;
};