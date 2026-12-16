import {
    IsIn,
    IsString,
    IsNotEmpty,
    Matches,
} from "class-validator";

export class CreateMessageDto {
    @IsIn(["user", "assistant"])
    role!: "user" | "assistant";

    @IsString()
    @IsNotEmpty()
    @Matches(/\S/, {
        message: "content 不能只包含空白字符",
    })
    content!: string;
}