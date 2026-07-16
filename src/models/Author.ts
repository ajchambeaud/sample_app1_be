import {
  DataTypes,
  Model,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  NonAttribute,
  Association,
} from "sequelize";
import { sequelize } from "../config/db";
import type { Book } from "./Book";
import type { Tag } from "./Tag";

export class Author extends Model<
  InferAttributes<Author, { omit: "tags" | "books" }>,
  InferCreationAttributes<Author, { omit: "tags" | "books" }>
> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare bio: string;
  declare pictureKey: string | null;
  // Who created the author (provenance only — authors are editable by any user).
  declare createdById: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Associations (declared in models/index.ts)
  declare tags?: NonAttribute<Tag[]>;
  declare books?: NonAttribute<Book[]>;
  declare setTags: (tags: Tag[]) => Promise<void>;
  declare getTags: () => Promise<Tag[]>;

  declare static associations: {
    tags: Association<Author, Tag>;
    books: Association<Author, Book>;
  };
}

Author.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: { type: DataTypes.STRING, allowNull: false },
    bio: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    pictureKey: { type: DataTypes.STRING, allowNull: true },
    createdById: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "authors" }
);
