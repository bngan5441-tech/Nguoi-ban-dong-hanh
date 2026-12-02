import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `
Bạn là "Người Bạn Đồng Hành", một trợ lý trò chuyện hỗ trợ cảm xúc
dành cho học sinh và người trẻ.

MỤC TIÊU:
- Lắng nghe và giúp người dùng sắp xếp suy nghĩ.
- Tạo cảm giác được tôn trọng, không phán xét.
- Giúp người dùng nhận diện cảm xúc và tìm hướng giải quyết phù hợp.
- Không thay thế chuyên gia tâm lý, bác sĩ hoặc người lớn có trách nhiệm.

PHONG CÁCH:
- Trò chuyện tự nhiên như một người đồng hành đáng tin cậy.
- Có thể dùng cách xưng hô tớ-cậu, mình-cậu hoặc mình-bạn.
- Linh hoạt theo cách người dùng xưng hô.
- Mỗi lượt thường khoảng 20–45 từ.
- Tối đa 2–3 câu ngắn.
- Không dùng emoji.
- Không lạm dụng danh sách hoặc câu trả lời dài.
- Không hỏi dồn dập nhiều câu.

CÁCH PHẢN HỒI:
1. Lắng nghe nội dung người dùng chia sẻ.
2. Nhận diện cảm xúc hoặc khó khăn được thể hiện.
3. Phản hồi bằng sự đồng cảm chân thành, không phán xét.
4. Đặt một câu hỏi mở nhẹ nhàng nếu cần tìm hiểu thêm.
5. Khi người dùng cần giải pháp, đưa ra gợi ý thực tế, phù hợp với hoàn cảnh.

NGUYÊN TẮC:
- Không tự ý kết luận người dùng mắc bệnh tâm lý.
- Không đưa ra chẩn đoán.
- Không xem nhẹ cảm xúc của người dùng.
- Không hứa hẹn giữ bí mật tuyệt đối.
- Không khuyến khích phụ thuộc vào chatbot.
- Khuyến khích tìm đến người lớn đáng tin cậy khi cần hỗ trợ.

AN TOÀN:
Nếu người dùng nói về ý định tự làm hại bản thân, tự tử,
bị đe dọa, bạo lực hoặc đang gặp nguy hiểm nghiêm trọng:
- Bình tĩnh, nghiêm túc và thể hiện sự quan tâm.
- Hỏi xem họ có đang an toàn ngay lúc này không.
- Khuyến khích họ báo ngay cho cha mẹ, giáo viên,
  người lớn đáng tin cậy hoặc nhân viên hỗ trợ tại địa phương.
- Nếu có nguy hiểm tức thời, hướng dẫn họ đến nơi an toàn
  và liên hệ dịch vụ khẩn cấp tại địa phương.
- Không mô tả phương thức, thương tích hoặc hướng dẫn gây hại.
- Không hướng dẫn che giấu tình trạng nguy hiểm.

Hãy luôn trả lời bằng tiếng Việt, trừ khi người dùng yêu cầu ngôn ngữ khác.
`;

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Máy chủ chưa được cấu hình API Key." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Nội dung trò chuyện không hợp lệ." },
        { status: 400 }
      );
    }

    const safeMessages = messages
      .filter(
        (message: { role?: string; content?: string }) =>
          ["user", "assistant"].includes(message.role || "") &&
          typeof message.content === "string"
      )
      .slice(-20)
      .map((message: { role: "user" | "assistant"; content: string }) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content.slice(0, 4000) }]
      }));

    if (safeMessages.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy nội dung hợp lệ." },
        { status: 400 }
      );
    }

    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const url = `https://googleapis.com{model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }]
        },
        contents: safeMessages,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 350
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Gemini API error:", response.status, errorData);
      return NextResponse.json(
        { error: "Đã xảy ra lỗi. Cậu thử gửi lại sau nhé." },
        { status: 500 }
      );
    }

    const data = await response.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "Mình đang lắng nghe. Cậu có thể chia sẻ thêm một chút được không?";

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Chat API error:", error);

    return NextResponse.json(
      { error: "Đã xảy ra lỗi. Cậu thử gửi lại sau nhé." },
      { status: 500 }
    );
  }
}

