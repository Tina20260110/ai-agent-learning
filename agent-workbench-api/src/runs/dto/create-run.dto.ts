import { IsNotEmpty, IsString, Matches } from "class-validator";

export class CreateRunDto {
    @IsString()
    @IsNotEmpty()
    @Matches(/\S/, { message: "question 不能只包含空白字符" })
    question!: string;
}