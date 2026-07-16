import {
  DataTypes,
  Model,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
} from "sequelize";
import { sequelize } from "../config/db";
import type { Book } from "./Book";

export class Tag extends Model<InferAttributes<Tag, { omit: "books" }>, InferCreationAttributes<Tag, { omit: "books" }>> {
  declare id: CreationOptional<string>;
  declare slug: string;
  declare displayText: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // belongsToMany(Book) association (declared in models/index.ts)
  declare books?: Book[];
  declare getBooks: (options?: { attributes?: string[] }) => Promise<Book[]>;
}

Tag.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    slug: { type: DataTypes.STRING, allowNull: false, unique: true },
    displayText: { type: DataTypes.STRING, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "tags" }
);
