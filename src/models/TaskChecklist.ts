import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISubtopic {
  _id?: string;
  title: string;
  completed: boolean;
}

export interface ITopic extends ISubtopic {
  subtopics: ISubtopic[];
}

export interface ITaskChecklist extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  topics: ITopic[];
}

const SubtopicSchema = new Schema({
  title: { type: String, required: true, trim: true },
  completed: { type: Boolean, default: false },
});

const TopicSchema = new Schema({
  title: { type: String, required: true, trim: true },
  completed: { type: Boolean, default: false },
  subtopics: { type: [SubtopicSchema], default: [] },
});

const TaskChecklistSchema = new Schema<ITaskChecklist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    topics: { type: [TopicSchema], default: [] },
  },
  { timestamps: true }
);

export default (mongoose.models.TaskChecklist as Model<ITaskChecklist>) ||
  mongoose.model<ITaskChecklist>("TaskChecklist", TaskChecklistSchema);
