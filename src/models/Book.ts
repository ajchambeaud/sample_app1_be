import {
  DataTypes,
  Model,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
  ForeignKey,
  NonAttribute,
  Association,
} from "sequelize";
import { sequelize } from "../config/db";
import { User } from "./User";
import { Tag } from "./Tag";
import type { Author } from "./Author";

export class Book extends Model<InferAttributes<Book, { omit: "tags" }>, InferCreationAttributes<Book, { omit: "tags" }>> {
  declare id: CreationOptional<string>;
  declare title: string;
  declare author: string;
  declare description: string;
  declare isbn: string | null;
  declare coverKey: string | null;
  declare ownerId: ForeignKey<User["id"]>;
  // Optional link to an Author entity; the `author` string above is always the display name.
  declare authorId: ForeignKey<Author["id"]> | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // belongsToMany(Tag) association (declared in models/index.ts)
  declare tags?: NonAttribute<Tag[]>;
  declare setTags: (tags: Tag[]) => Promise<void>;
  declare getTags: () => Promise<Tag[]>;

  // belongsTo(Author) association (declared in models/index.ts)
  declare authorProfile?: NonAttribute<Author | null>;

  declare static associations: {
    tags: Association<Book, Tag>;
  };
}

Book.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: { type: DataTypes.STRING, allowNull: false },
    author: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    isbn: { type: DataTypes.STRING, allowNull: true },
    coverKey: { type: DataTypes.STRING, allowNull: true },
    ownerId: { type: DataTypes.UUID, allowNull: false },
    authorId: { type: DataTypes.UUID, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "books" }
);
